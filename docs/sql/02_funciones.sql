-- =====================================================================
-- ERP Bancario Integral Cloud — 02 FUNCIONES (Capa 3: casos de uso transaccionales)
-- Toda escritura pasa por estas funciones (RPC). Cada una registra, valida,
-- contabiliza y audita dentro de una sola transacción ACID.
-- =====================================================================

-- ---------- Utilidades de identidad -----------------------------------
create or replace function rol_actual() returns rol_usuario
language sql stable security definer set search_path = public as $$
  select rol from perfiles where id = auth.uid()
$$;

create or replace function mi_cliente_id() returns uuid
language sql stable security definer set search_path = public as $$
  select cliente_id from perfiles where id = auth.uid()
$$;

create or replace function es_personal() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(rol_actual() <> 'cliente', false)
$$;

create or replace function exigir_rol(variadic p_roles text[]) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if rol_actual() is null or not (rol_actual()::text = any(p_roles)) then
    raise exception 'No autorizado: se requiere uno de los roles %', p_roles using errcode = '42501';
  end if;
end $$;

-- ---------- Auditoría y eventos (dominio 9) ---------------------------
create or replace function _auditar(p_accion text, p_entidad text, p_id uuid, p_detalle jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into auditoria (usuario_id, rol, accion, entidad, entidad_id, detalle)
  values (auth.uid(), rol_actual()::text, p_accion, p_entidad, p_id, p_detalle)
$$;

create or replace function _publicar(p_tipo text, p_dominio text, p_id uuid, p_payload jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into eventos (tipo, dominio, entidad_id, payload) values (p_tipo, p_dominio, p_id, p_payload)
$$;

-- Perfil automático al registrarse un usuario en Supabase Auth
create or replace function _nuevo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, email, nombre) values (new.id, new.email, split_part(new.email, '@', 1));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function _nuevo_usuario();

-- ---------- Núcleo: flujo REGISTRAR → VALIDAR → CONTABILIZAR → AUDITAR --
-- p_signo: +1 abona a la cuenta, -1 debita la cuenta.
-- p_asientos: [{"cuenta":"1105 Caja","debito":100,"credito":0}, ...]  (deben cuadrar)
create or replace function _operacion(
  p_cuenta uuid, p_tipo tipo_trx, p_monto numeric, p_canal canal_tipo,
  p_signo int, p_asientos jsonb, p_referencia jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_cta cuentas%rowtype;
  v_trx uuid;
  v_motivo text;
  v_recientes int;
  v_deb numeric; v_cre numeric;
  a jsonb;
begin
  -- 1) REGISTRAR
  insert into transacciones (cuenta_id, tipo, monto, canal, referencia, creada_por)
  values (p_cuenta, p_tipo, p_monto, p_canal, p_referencia, auth.uid())
  returning id into v_trx;

  -- 2) VALIDAR (reglas de negocio + riesgo / AML)
  select * into v_cta from cuentas where id = p_cuenta for update;
  if not found then v_motivo := 'Cuenta inexistente';
  elsif v_cta.estado <> 'activa' then v_motivo := 'Cuenta no activa';
  elsif not (select activo from canales where canal = p_canal) then v_motivo := 'Canal ' || p_canal || ' inactivo';
  elsif p_monto is null or p_monto <= 0 then v_motivo := 'El monto debe ser mayor que 0';
  elsif p_signo < 0 and v_cta.saldo < p_monto then v_motivo := 'Saldo insuficiente';
  end if;

  if v_motivo is null then
    if p_monto >= 100000000 then
      insert into alertas_riesgo (transaccion_id, tipo, nivel, descripcion)
      values (v_trx, 'aml', 'alto', 'Operación >= 100.000.000 retenida para revisión');
      v_motivo := 'Retenida por AML (nivel alto)';
    elsif p_monto >= 10000000 then
      insert into alertas_riesgo (transaccion_id, tipo, nivel, descripcion)
      values (v_trx, 'aml', 'medio', 'Operación >= 10.000.000 (reporte AML)');
    end if;
    select count(*) into v_recientes from transacciones
     where cuenta_id = p_cuenta and created_at > now() - interval '10 minutes';
    if v_recientes > 5 then
      insert into alertas_riesgo (transaccion_id, tipo, nivel, descripcion)
      values (v_trx, 'fraude', 'medio', 'Más de 5 operaciones en 10 minutos en la misma cuenta');
    end if;
  end if;

  if v_motivo is not null then
    update transacciones set estado = 'rechazada', motivo_rechazo = v_motivo where id = v_trx;
    perform _auditar('operacion_rechazada', 'transacciones', v_trx,
                     jsonb_build_object('tipo', p_tipo, 'monto', p_monto, 'motivo', v_motivo));
    return jsonb_build_object('transaccion_id', v_trx, 'estado', 'rechazada', 'motivo', v_motivo);
  end if;
  update transacciones set estado = 'validada' where id = v_trx;

  -- 3) CONTABILIZAR (saldo + partida doble)
  select coalesce(sum((x->>'debito')::numeric),0), coalesce(sum((x->>'credito')::numeric),0)
    into v_deb, v_cre from jsonb_array_elements(p_asientos) x;
  if v_deb <> v_cre then raise exception 'Asientos descuadrados: % vs %', v_deb, v_cre; end if;

  update cuentas set saldo = saldo + p_signo * p_monto where id = p_cuenta returning * into v_cta;
  for a in select * from jsonb_array_elements(p_asientos) loop
    insert into asientos_contables (transaccion_id, cuenta_contable, debito, credito, descripcion)
    values (v_trx, a->>'cuenta', coalesce((a->>'debito')::numeric,0), coalesce((a->>'credito')::numeric,0), p_tipo::text);
  end loop;
  update transacciones set estado = 'contabilizada', saldo_resultante = v_cta.saldo where id = v_trx;

  -- 4) AUDITAR + publicar evento
  perform _auditar('operacion_contabilizada', 'transacciones', v_trx,
                   jsonb_build_object('tipo', p_tipo, 'monto', p_monto, 'canal', p_canal, 'saldo', v_cta.saldo));
  perform _publicar('TransaccionRegistrada', 'operaciones', v_trx,
                    jsonb_build_object('cuenta', v_cta.numero, 'tipo', p_tipo, 'monto', p_monto, 'canal', p_canal));

  return jsonb_build_object('transaccion_id', v_trx, 'estado', 'contabilizada', 'saldo', v_cta.saldo);
end $$;

create or replace function _cuenta_pasivo(p_cuenta uuid) returns text
language sql stable security definer set search_path = public as $$
  select case tipo when 'ahorro' then '2105 Depósitos de ahorro' else '2110 Depósitos en cuenta corriente' end
  from cuentas where id = p_cuenta
$$;

create or replace function _exigir_dueno_o_personal(p_cuenta uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if rol_actual() is null then raise exception 'No autenticado' using errcode = '42501'; end if;
  if rol_actual() = 'cliente' and not exists
     (select 1 from cuentas where id = p_cuenta and cliente_id = mi_cliente_id()) then
    raise exception 'No autorizado: la cuenta no pertenece al cliente' using errcode = '42501';
  end if;
end $$;

-- ---------- UC-001 Registrar y administrar clientes ------------------
create or replace function registrar_cliente(p_tipo text, p_documento text, p_nombre text,
  p_email text default null, p_telefono text default null, p_ingresos numeric default 0)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform exigir_rol('asesor','gerente','admin_ti');
  insert into clientes (tipo, documento, nombre, email, telefono, ingresos_mensuales, creado_por)
  values (p_tipo::tipo_cliente, p_documento, p_nombre, p_email, p_telefono, coalesce(p_ingresos,0), auth.uid())
  returning id into v_id;
  perform _auditar('registrar_cliente', 'clientes', v_id, jsonb_build_object('documento', p_documento));
  return v_id;
end $$;

create or replace function actualizar_kyc(p_cliente uuid, p_estado text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rol('asesor','gerente');
  update clientes set kyc_estado = p_estado::estado_kyc where id = p_cliente;
  perform _auditar('actualizar_kyc', 'clientes', p_cliente, jsonb_build_object('estado', p_estado));
  if p_estado = 'aprobado' then
    perform _publicar('ClienteVinculado', 'clientes', p_cliente, '{}');
  end if;
end $$;

-- Vincula un usuario (rol cliente) con su registro de cliente
create or replace function vincular_usuario_cliente(p_email text, p_cliente uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rol('asesor','gerente','admin_ti');
  update perfiles set cliente_id = p_cliente, rol = 'cliente' where email = p_email;
  if not found then raise exception 'No existe un usuario con correo %', p_email; end if;
  perform _auditar('vincular_usuario_cliente', 'clientes', p_cliente, jsonb_build_object('email', p_email));
end $$;

-- ---------- UC-002 / UC-003 Abrir cuenta ------------------------------
create or replace function abrir_cuenta(p_cliente uuid, p_tipo text, p_oficina uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_num text;
begin
  if rol_actual() = 'cliente' then
    if p_cliente <> mi_cliente_id() then raise exception 'No autorizado' using errcode = '42501'; end if;
  else perform exigir_rol('asesor','gerente');
  end if;
  if (select kyc_estado from clientes where id = p_cliente) <> 'aprobado' then
    raise exception 'El cliente no tiene KYC aprobado (RN-02)';
  end if;
  v_num := case when p_tipo = 'ahorro' then '40' else '60' end || lpad((floor(random()*1e8))::bigint::text, 8, '0');
  insert into cuentas (cliente_id, tipo, numero, oficina_id, tasa_ea)
  values (p_cliente, p_tipo::tipo_cuenta, v_num, p_oficina, case when p_tipo = 'ahorro' then 0.0150 else 0 end)
  returning id into v_id;
  perform _auditar('abrir_cuenta', 'cuentas', v_id, jsonb_build_object('tipo', p_tipo, 'numero', v_num));
  perform _publicar('CuentaAbierta', 'captacion', v_id, jsonb_build_object('tipo', p_tipo, 'numero', v_num));
  return v_id;
end $$;

-- ---------- UC-010 Depósitos y retiros -------------------------------
create or replace function registrar_operacion(p_cuenta uuid, p_tipo text, p_monto numeric, p_canal text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_pas text := _cuenta_pasivo(p_cuenta);
begin
  perform _exigir_dueno_o_personal(p_cuenta);
  if p_tipo = 'deposito' then
    return _operacion(p_cuenta, 'deposito', p_monto, p_canal::canal_tipo, 1,
      jsonb_build_array(jsonb_build_object('cuenta','1105 Caja','debito',p_monto,'credito',0),
                        jsonb_build_object('cuenta',v_pas,'debito',0,'credito',p_monto)));
  elsif p_tipo = 'retiro' then
    return _operacion(p_cuenta, 'retiro', p_monto, p_canal::canal_tipo, -1,
      jsonb_build_array(jsonb_build_object('cuenta',v_pas,'debito',p_monto,'credito',0),
                        jsonb_build_object('cuenta','1105 Caja','debito',0,'credito',p_monto)));
  else
    raise exception 'Tipo de operación no soportado: %', p_tipo;
  end if;
end $$;

-- ---------- UC-010 Transferencias ------------------------------------
create or replace function transferir(p_origen uuid, p_destino uuid, p_monto numeric, p_canal text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r1 jsonb; r2 jsonb;
begin
  perform _exigir_dueno_o_personal(p_origen);
  if p_origen = p_destino then raise exception 'Origen y destino deben ser distintos'; end if;
  r1 := _operacion(p_origen, 'transferencia_salida', p_monto, p_canal::canal_tipo, -1,
    jsonb_build_array(jsonb_build_object('cuenta',_cuenta_pasivo(p_origen),'debito',p_monto,'credito',0),
                      jsonb_build_object('cuenta','2199 Transferencias en tránsito','debito',0,'credito',p_monto)),
    jsonb_build_object('destino', p_destino));
  if r1->>'estado' <> 'contabilizada' then return r1; end if;
  r2 := _operacion(p_destino, 'transferencia_entrada', p_monto, p_canal::canal_tipo, 1,
    jsonb_build_array(jsonb_build_object('cuenta','2199 Transferencias en tránsito','debito',p_monto,'credito',0),
                      jsonb_build_object('cuenta',_cuenta_pasivo(p_destino),'debito',0,'credito',p_monto)),
    jsonb_build_object('origen', p_origen));
  return jsonb_build_object('salida', r1, 'entrada', r2, 'estado', r2->>'estado');
end $$;

-- ---------- UC-004 Constituir CDT ------------------------------------
create or replace function constituir_cdt(p_cuenta uuid, p_monto numeric, p_tasa_ea numeric,
  p_plazo_dias int, p_canal text default 'oficina')
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; v_cdt uuid; v_cli uuid; v_int numeric;
begin
  perform _exigir_dueno_o_personal(p_cuenta);
  if p_plazo_dias not in (90,180,360,540) then raise exception 'Plazo inválido (90, 180, 360 o 540 días)'; end if;
  r := _operacion(p_cuenta, 'apertura_cdt', p_monto, p_canal::canal_tipo, -1,
    jsonb_build_array(jsonb_build_object('cuenta',_cuenta_pasivo(p_cuenta),'debito',p_monto,'credito',0),
                      jsonb_build_object('cuenta','2107 Certificados de depósito a término','debito',0,'credito',p_monto)));
  if r->>'estado' <> 'contabilizada' then return r; end if;
  select cliente_id into v_cli from cuentas where id = p_cuenta;
  v_int := round(p_monto * (power(1 + p_tasa_ea, p_plazo_dias / 360.0) - 1), 2);   -- RN-06
  insert into cdts (cliente_id, cuenta_origen_id, monto, tasa_ea, plazo_dias, fecha_vencimiento, interes_estimado)
  values (v_cli, p_cuenta, p_monto, p_tasa_ea, p_plazo_dias, current_date + p_plazo_dias, v_int)
  returning id into v_cdt;
  perform _auditar('constituir_cdt', 'cdts', v_cdt, jsonb_build_object('monto', p_monto, 'plazo', p_plazo_dias));
  perform _publicar('CDTConstituido', 'captacion', v_cdt, jsonb_build_object('monto', p_monto, 'interes', v_int));
  return r || jsonb_build_object('cdt_id', v_cdt, 'interes_estimado', v_int);
end $$;

-- ---------- UC-006 Solicitar crédito ---------------------------------
create or replace function tasa_mensual_linea(p_tipo tipo_credito) returns numeric
language sql immutable as $$
  select case p_tipo when 'hipotecario' then 0.0100 when 'vehicular' then 0.0140
                     when 'educativo' then 0.0110 else 0.0190 end
$$;

create or replace function cuota_francesa(p_monto numeric, p_tasa numeric, p_n int) returns numeric
language sql immutable as $$
  select round(p_monto * p_tasa / (1 - power(1 + p_tasa, -p_n)), 2)        -- RN-03
$$;

create or replace function solicitar_credito(p_cliente uuid, p_tipo text, p_monto numeric,
  p_plazo int, p_cuenta_desembolso uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_tasa numeric;
begin
  if rol_actual() = 'cliente' then
    if p_cliente <> mi_cliente_id() then raise exception 'No autorizado' using errcode = '42501'; end if;
  else perform exigir_rol('asesor','gerente');
  end if;
  if not exists (select 1 from cuentas where id = p_cuenta_desembolso and cliente_id = p_cliente) then
    raise exception 'La cuenta de desembolso no pertenece al cliente';
  end if;
  v_tasa := tasa_mensual_linea(p_tipo::tipo_credito);
  insert into creditos (cliente_id, tipo, monto, plazo_meses, tasa_mensual, cuota_estimada, cuenta_desembolso_id)
  values (p_cliente, p_tipo::tipo_credito, p_monto, p_plazo, v_tasa, cuota_francesa(p_monto, v_tasa, p_plazo), p_cuenta_desembolso)
  returning id into v_id;
  perform _auditar('solicitar_credito', 'creditos', v_id, jsonb_build_object('tipo', p_tipo, 'monto', p_monto, 'plazo', p_plazo));
  return v_id;
end $$;

-- ---------- UC-007 Evaluar y aprobar crédito -------------------------
-- RN-04: score 0..1000, aprueba si >= 600
create or replace function score_credito(p_credito uuid) returns int
language plpgsql stable security definer set search_path = public as $$
declare c creditos%rowtype; cl clientes%rowtype; v_saldo numeric; v_score numeric := 400;
begin
  select * into c from creditos where id = p_credito;
  select * into cl from clientes where id = c.cliente_id;
  select coalesce(sum(saldo),0) into v_saldo from cuentas where cliente_id = c.cliente_id;
  if cl.kyc_estado = 'aprobado' then v_score := v_score + 100; end if;
  -- capacidad de pago: cuota / ingresos
  if cl.ingresos_mensuales > 0 then
    v_score := v_score + greatest(0, least(300, 300 * (1 - (c.cuota_estimada / cl.ingresos_mensuales) / 0.4)));
  end if;
  -- respaldo en depósitos
  v_score := v_score + least(200, 200 * v_saldo / c.monto);
  return least(1000, round(v_score))::int;
end $$;

create or replace function evaluar_credito(p_credito uuid, p_decision text, p_observacion text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c creditos%rowtype; v_score int;
begin
  perform exigir_rol('analista_credito','gerente');
  select * into c from creditos where id = p_credito for update;
  if c.estado <> 'solicitado' then raise exception 'El crédito no está en estado solicitado'; end if;
  if c.monto > 200000000 and rol_actual() <> 'gerente' then
    raise exception 'Créditos mayores a 200.000.000 requieren aprobación del gerente (comité)';
  end if;
  v_score := score_credito(p_credito);
  if p_decision = 'aprobar' and v_score < 600 then
    raise exception 'Score % insuficiente (mínimo 600)', v_score;
  end if;
  update creditos set estado = case when p_decision = 'aprobar' then 'aprobado' else 'rechazado' end::estado_credito,
         score = v_score, observacion = p_observacion, evaluado_por = auth.uid()
   where id = p_credito;
  perform _auditar('evaluar_credito', 'creditos', p_credito, jsonb_build_object('decision', p_decision, 'score', v_score));
  if p_decision = 'aprobar' then
    perform _publicar('CreditoAprobado', 'colocacion', p_credito, jsonb_build_object('monto', c.monto, 'score', v_score));
  end if;
  return jsonb_build_object('estado', p_decision, 'score', v_score);
end $$;

-- ---------- UC-008 / UC-009 Desembolsar y generar amortización -------
create or replace function desembolsar_credito(p_credito uuid, p_canal text default 'oficina')
returns jsonb language plpgsql security definer set search_path = public as $$
declare c creditos%rowtype; r jsonb; v_saldo numeric; v_int numeric; v_cap numeric; v_cuota numeric; k int;
begin
  perform exigir_rol('cajero','gerente');
  select * into c from creditos where id = p_credito for update;
  if c.estado <> 'aprobado' then raise exception 'El crédito debe estar aprobado'; end if;

  r := _operacion(c.cuenta_desembolso_id, 'desembolso', c.monto, p_canal::canal_tipo, 1,
    jsonb_build_array(jsonb_build_object('cuenta','1410 Cartera de créditos','debito',c.monto,'credito',0),
                      jsonb_build_object('cuenta',_cuenta_pasivo(c.cuenta_desembolso_id),'debito',0,'credito',c.monto)),
    jsonb_build_object('credito', p_credito));
  if r->>'estado' <> 'contabilizada' then return r; end if;

  v_cuota := cuota_francesa(c.monto, c.tasa_mensual, c.plazo_meses);
  v_saldo := c.monto;
  for k in 1..c.plazo_meses loop
    v_int := round(v_saldo * c.tasa_mensual, 2);
    v_cap := case when k = c.plazo_meses then v_saldo else v_cuota - v_int end;
    v_saldo := v_saldo - v_cap;
    insert into cuotas (credito_id, numero, fecha_vencimiento, capital, interes, valor, saldo_despues)
    values (p_credito, k, (current_date + make_interval(months => k))::date, v_cap, v_int, v_cap + v_int, v_saldo);
  end loop;

  update creditos set estado = 'desembolsado' where id = p_credito;
  perform _auditar('desembolsar_credito', 'creditos', p_credito, jsonb_build_object('monto', c.monto, 'cuotas', c.plazo_meses));
  perform _publicar('CreditoDesembolsado', 'colocacion', p_credito, jsonb_build_object('monto', c.monto));
  return r;
end $$;

-- ---------- UC-010 Pagar cuota (pagos y recaudos) --------------------
create or replace function pagar_cuota(p_cuota uuid, p_cuenta uuid, p_canal text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare q cuotas%rowtype; r jsonb;
begin
  perform _exigir_dueno_o_personal(p_cuenta);
  select * into q from cuotas where id = p_cuota for update;
  if q.estado = 'pagada' then raise exception 'La cuota ya está pagada'; end if;
  r := _operacion(p_cuenta, 'pago_cuota', q.valor, p_canal::canal_tipo, -1,
    jsonb_build_array(jsonb_build_object('cuenta',_cuenta_pasivo(p_cuenta),'debito',q.valor,'credito',0),
                      jsonb_build_object('cuenta','1410 Cartera de créditos','debito',0,'credito',q.capital),
                      jsonb_build_object('cuenta','4102 Ingresos por intereses','debito',0,'credito',q.interes)),
    jsonb_build_object('cuota', p_cuota, 'credito', q.credito_id));
  if r->>'estado' <> 'contabilizada' then return r; end if;
  update cuotas set estado = 'pagada', pagada_en = now() where id = p_cuota;
  if not exists (select 1 from cuotas where credito_id = q.credito_id and estado = 'pendiente') then
    update creditos set estado = 'pagado' where id = q.credito_id;
  end if;
  perform _publicar('PagoRecaudoRegistrado', 'operaciones', p_cuota,
                    jsonb_build_object('credito', q.credito_id, 'cuota', q.numero, 'valor', q.valor));
  return r;
end $$;

-- ---------- UC-013 Cerrar alerta de riesgo ---------------------------
create or replace function cerrar_alerta(p_alerta uuid, p_nota text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rol('oficial_riesgos','gerente');
  update alertas_riesgo set estado = 'cerrada', nota_cierre = p_nota where id = p_alerta;
  perform _auditar('cerrar_alerta', 'alertas_riesgo', p_alerta, jsonb_build_object('nota', p_nota));
end $$;

-- ---------- UC-015 Asignar rol ---------------------------------------
create or replace function asignar_rol(p_usuario uuid, p_rol text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rol('admin_ti','oficial_seguridad');
  update perfiles set rol = p_rol::rol_usuario where id = p_usuario;
  perform _auditar('asignar_rol', 'perfiles', p_usuario, jsonb_build_object('rol', p_rol));
end $$;

-- ---------- UC-020 Administrar canales -------------------------------
create or replace function cambiar_canal(p_canal text, p_activo boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rol('admin_ti');
  update canales set activo = p_activo where canal = p_canal::canal_tipo;
  perform _auditar('cambiar_canal', 'canales', null, jsonb_build_object('canal', p_canal, 'activo', p_activo));
end $$;

-- ---------- UC-018 BI: vistas de analítica (respetan RLS) ------------
create or replace view v_kpis with (security_invoker = true) as
select
  (select coalesce(sum(saldo),0) from cuentas)                                    as captacion_cuentas,
  (select coalesce(sum(monto),0) from cdts where estado = 'vigente')              as captacion_cdt,
  (select coalesce(sum(capital),0) from cuotas where estado = 'pendiente')       as cartera_vigente,
  (select count(*) from clientes)                                                 as clientes,
  (select count(*) from transacciones where estado = 'contabilizada')             as operaciones_ok,
  (select count(*) from transacciones where estado = 'rechazada')                 as operaciones_rechazadas,
  (select count(*) from alertas_riesgo where estado = 'abierta')                  as alertas_abiertas;

create or replace view v_operaciones_por_canal with (security_invoker = true) as
select canal, count(*) as operaciones, coalesce(sum(monto),0) as monto
from transacciones where estado = 'contabilizada' group by canal;

create or replace view v_operaciones_por_dia with (security_invoker = true) as
select date_trunc('day', created_at)::date as dia, count(*) as operaciones, coalesce(sum(monto),0) as monto
from transacciones where estado = 'contabilizada' group by 1 order by 1;

create or replace view v_creditos_por_linea with (security_invoker = true) as
select tipo, estado, count(*) as creditos, coalesce(sum(monto),0) as monto from creditos group by tipo, estado;

create or replace view v_balance_contable with (security_invoker = true) as
select cuenta_contable, sum(debito) as debitos, sum(credito) as creditos, sum(debito) - sum(credito) as saldo
from asientos_contables group by cuenta_contable order by cuenta_contable;

create or replace view v_informe_regulatorio with (security_invoker = true) as
select t.created_at, c.numero as cuenta, cl.documento, cl.nombre, t.tipo, t.monto, t.canal, t.estado
from transacciones t join cuentas c on c.id = t.cuenta_id join clientes cl on cl.id = c.cliente_id
where t.monto >= 10000000 order by t.created_at desc;

-- ---------- Permisos de ejecución ------------------------------------
revoke execute on all functions in schema public from public, anon;
grant execute on function rol_actual, mi_cliente_id, es_personal, registrar_cliente, actualizar_kyc,
  vincular_usuario_cliente, abrir_cuenta, registrar_operacion, transferir, constituir_cdt, solicitar_credito,
  evaluar_credito, desembolsar_credito, pagar_cuota, cerrar_alerta, asignar_rol, cambiar_canal,
  score_credito, cuota_francesa, tasa_mensual_linea to authenticated;
-- Las funciones con prefijo "_" son internas: no se exponen al cliente.
-- (Supabase da EXECUTE por defecto a 'authenticated'; se retira explícitamente.)
revoke execute on function _operacion, _auditar, _publicar, _cuenta_pasivo, _exigir_dueno_o_personal,
  _nuevo_usuario, exigir_rol from authenticated;

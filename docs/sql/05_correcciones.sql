-- =====================================================================
-- ERP Bancario Integral Cloud — 05 CORRECCIONES (ejecutar DESPUÉS de 01 a 04)
-- Cambios mínimos encontrados al probar los scripts en PostgreSQL:
--   1. abrir_cuenta y solicitar_credito: un usuario con rol 'cliente' SIN cliente vinculado
--      (cualquier usuario recién registrado) podía operar a nombre de otro cliente, porque
--      `p_cliente <> mi_cliente_id()` da NULL cuando mi_cliente_id() es NULL. Se usa IS DISTINCT FROM.
--   2. buscar_cuenta_destino: el cliente no puede leer cuentas ajenas (RLS), así que no podía
--      obtener el id de la cuenta destino de una transferencia. Esta función resuelve el número.
--   3. actualizar_cliente: UC-001 pide "crear y editar clientes" y no había RPC de edición.
-- =====================================================================

-- ---------- 1. Corrección de autorización ----------------------------
create or replace function abrir_cuenta(p_cliente uuid, p_tipo text, p_oficina uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_num text;
begin
  if rol_actual() = 'cliente' then
    if p_cliente is distinct from mi_cliente_id() then raise exception 'No autorizado' using errcode = '42501'; end if;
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

create or replace function solicitar_credito(p_cliente uuid, p_tipo text, p_monto numeric,
  p_plazo int, p_cuenta_desembolso uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_tasa numeric;
begin
  if rol_actual() = 'cliente' then
    if p_cliente is distinct from mi_cliente_id() then raise exception 'No autorizado' using errcode = '42501'; end if;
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

-- ---------- 2. Resolver la cuenta destino por número (UC-010) --------
-- Devuelve el id y el titular enmascarado; no expone saldos ni datos del cliente.
create or replace function buscar_cuenta_destino(p_numero text)
returns table (id uuid, numero text, tipo tipo_cuenta, titular text)
language plpgsql stable security definer set search_path = public as $$
begin
  if rol_actual() is null then raise exception 'No autenticado' using errcode = '42501'; end if;
  return query
    select c.id, c.numero, c.tipo, left(cl.nombre, 3) || '***'
    from cuentas c join clientes cl on cl.id = c.cliente_id
    where c.numero = trim(p_numero) and c.estado = 'activa';
end $$;

-- ---------- 3. Editar cliente (UC-001) --------------------------------
create or replace function actualizar_cliente(p_cliente uuid, p_nombre text, p_email text default null,
  p_telefono text default null, p_ingresos numeric default 0)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rol('asesor','gerente','admin_ti');
  update clientes set nombre = p_nombre, email = p_email, telefono = p_telefono,
         ingresos_mensuales = coalesce(p_ingresos, 0)
   where id = p_cliente;
  if not found then raise exception 'Cliente inexistente'; end if;
  perform _auditar('actualizar_cliente', 'clientes', p_cliente,
                   jsonb_build_object('nombre', p_nombre, 'ingresos', p_ingresos));
end $$;

-- ---------- Permisos de las funciones nuevas --------------------------
revoke execute on function buscar_cuenta_destino, actualizar_cliente from public, anon;
grant execute on function buscar_cuenta_destino, actualizar_cliente to authenticated;

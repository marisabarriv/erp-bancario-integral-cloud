-- =====================================================================
-- ERP Bancario Integral Cloud — 08 SUBDOMINIOS (ejecutar DESPUÉS de 01 a 07)
-- Completa los subdominios que pide el enunciado y que no estaban en el núcleo:
--   · Dominio 5 Gestión financiera: TESORERÍA (encaje, liquidez, inversión de excedentes,
--     brecha de liquidez) y PRESUPUESTO (planeado vs. ejecutado desde el libro contable).
--   · Dominio 6 Operaciones: CONCILIACIONES (auxiliares vs. libro mayor).
--   · Dominio 3 Clientes: EXPEDIENTES DIGITALES (documentos KYC en Supabase Storage).
--   · Dominio 4 Riesgos: RIESGO OPERACIONAL (eventos por categoría de Basilea, matriz P×I).
--   · Dominio 8 BI: vista v_cartera_riesgo que alimenta los MODELOS PREDICTIVOS (PD, pérdida
--     esperada y pronóstico, calculados en la capa de dominio).
-- Mismo patrón del núcleo: lectura por RLS según rol, escritura SOLO por funciones RPC que
-- validan el rol, contabilizan en partida doble cuando hay dinero, auditan y publican eventos.
-- Se puede ejecutar varias veces (las tablas y políticas se crean si no existen y los datos de
-- demostración se cargan solo la primera vez).
-- =====================================================================

-- =====================================================================
-- 1. TESORERÍA (dominio 5)
-- =====================================================================
-- Operaciones de tesorería: inversión de excedentes de liquidez (TES, CDT interbancario, repos…)
create table if not exists operaciones_tesoreria (
  id                uuid primary key default gen_random_uuid(),
  instrumento       text not null,
  monto             numeric(18,2) not null check (monto > 0),
  tasa_ea           numeric(6,4) not null check (tasa_ea >= 0 and tasa_ea < 1),
  plazo_dias        int not null check (plazo_dias between 1 and 3650),
  fecha_inicio      date not null default current_date,
  fecha_vencimiento date not null,
  rendimiento       numeric(18,2),
  estado            text not null default 'vigente' check (estado in ('vigente','redimida')),
  creada_por        uuid references auth.users(id),
  created_at        timestamptz not null default now()
);

-- Los asientos de tesorería no nacen de una cuenta de cliente: se enlazan a la operación de tesorería.
alter table asientos_contables alter column transaccion_id drop not null;
alter table asientos_contables add column if not exists operacion_tesoreria_id uuid references operaciones_tesoreria(id);

-- Saldo contable de una cuenta del libro mayor (naturaleza débito: activos; crédito: pasivos e ingresos)
create or replace function saldo_contable(p_cuenta text) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(case when left(p_cuenta,1) in ('1','5','6') then debito - credito else credito - debito end), 0)
  from asientos_contables where cuenta_contable = p_cuenta
$$;

-- Encaje legal requerido (Banco de la República): 8 % de depósitos a la vista y 3,5 % de CDT.
-- Las mismas tasas están en src/domain/rules/tesoreria.ts (ENCAJE_VISTA, ENCAJE_CDT).
create or replace function encaje_requerido() returns numeric
language sql stable security definer set search_path = public as $$
  select round(0.08  * (saldo_contable('2105 Depósitos de ahorro') + saldo_contable('2110 Depósitos en cuenta corriente'))
             + 0.035 * saldo_contable('2107 Certificados de depósito a término'), 2)
$$;

-- Asiento de tesorería en partida doble
create or replace function _asiento_tesoreria(p_op uuid, p_asientos jsonb, p_desc text) returns void
language plpgsql security definer set search_path = public as $$
declare a jsonb; v_deb numeric; v_cre numeric;
begin
  select coalesce(sum((x->>'debito')::numeric),0), coalesce(sum((x->>'credito')::numeric),0)
    into v_deb, v_cre from jsonb_array_elements(p_asientos) x;
  if v_deb <> v_cre then raise exception 'Asientos descuadrados: % vs %', v_deb, v_cre; end if;
  for a in select * from jsonb_array_elements(p_asientos) loop
    insert into asientos_contables (operacion_tesoreria_id, cuenta_contable, debito, credito, descripcion)
    values (p_op, a->>'cuenta', coalesce((a->>'debito')::numeric,0), coalesce((a->>'credito')::numeric,0), p_desc);
  end loop;
end $$;

-- Invertir excedentes: la caja que queda después de invertir debe cubrir el encaje (RN-T1).
create or replace function invertir_excedentes(p_instrumento text, p_monto numeric, p_tasa_ea numeric, p_plazo_dias int)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_caja numeric; v_encaje numeric;
begin
  perform exigir_rol('director_financiero','gerente');
  if p_monto is null or p_monto <= 0 then raise exception 'El monto debe ser mayor que 0'; end if;
  if coalesce(trim(p_instrumento), '') = '' then raise exception 'Indica el instrumento de inversión'; end if;
  v_caja := saldo_contable('1105 Caja');
  v_encaje := encaje_requerido();
  if v_caja - p_monto < v_encaje then
    raise exception 'Excede el excedente de liquidez: caja % − inversión % < encaje requerido %',
      round(v_caja), round(p_monto), round(v_encaje);
  end if;

  insert into operaciones_tesoreria (instrumento, monto, tasa_ea, plazo_dias, fecha_vencimiento, creada_por)
  values (trim(p_instrumento), p_monto, p_tasa_ea, p_plazo_dias, current_date + p_plazo_dias, auth.uid())
  returning id into v_id;
  perform _asiento_tesoreria(v_id,
    jsonb_build_array(jsonb_build_object('cuenta','1302 Inversiones de tesorería','debito',p_monto,'credito',0),
                      jsonb_build_object('cuenta','1105 Caja','debito',0,'credito',p_monto)),
    'Inversión de tesorería');
  perform _auditar('invertir_excedentes', 'operaciones_tesoreria', v_id,
                   jsonb_build_object('instrumento', p_instrumento, 'monto', p_monto, 'tasa_ea', p_tasa_ea));
  perform _publicar('InversionTesoreriaRealizada', 'gestion-financiera', v_id,
                    jsonb_build_object('instrumento', p_instrumento, 'monto', p_monto));
  return v_id;
end $$;

-- Redimir una inversión: devuelve el capital a caja y causa el rendimiento por los días transcurridos.
create or replace function redimir_inversion(p_op uuid) returns numeric
language plpgsql security definer set search_path = public as $$
declare o operaciones_tesoreria%rowtype; v_dias int; v_rend numeric;
begin
  perform exigir_rol('director_financiero','gerente');
  select * into o from operaciones_tesoreria where id = p_op for update;
  if not found then raise exception 'Operación de tesorería inexistente'; end if;
  if o.estado <> 'vigente' then raise exception 'La inversión ya fue redimida'; end if;
  v_dias := least(greatest(current_date - o.fecha_inicio, 0), o.plazo_dias);
  v_rend := round(o.monto * (power(1 + o.tasa_ea, v_dias / 365.0) - 1), 2);

  update operaciones_tesoreria set estado = 'redimida', rendimiento = v_rend where id = p_op;
  perform _asiento_tesoreria(p_op,
    jsonb_build_array(jsonb_build_object('cuenta','1105 Caja','debito',o.monto + v_rend,'credito',0),
                      jsonb_build_object('cuenta','1302 Inversiones de tesorería','debito',0,'credito',o.monto),
                      jsonb_build_object('cuenta','4103 Rendimientos de inversiones','debito',0,'credito',v_rend)),
    'Redención de inversión de tesorería');
  perform _auditar('redimir_inversion', 'operaciones_tesoreria', p_op, jsonb_build_object('rendimiento', v_rend, 'dias', v_dias));
  perform _publicar('InversionTesoreriaRedimida', 'gestion-financiera', p_op, jsonb_build_object('rendimiento', v_rend));
  return v_rend;
end $$;

-- Posición de tesorería (una fila). security_invoker: solo la ven los roles que leen la contabilidad.
create or replace view v_tesoreria with (security_invoker = true) as
with s as (
  select cuenta_contable c, sum(debito) d, sum(credito) k from asientos_contables group by cuenta_contable
)
select
  coalesce((select d - k from s where c = '1105 Caja'), 0)                                  as caja,
  coalesce((select k - d from s where c = '2105 Depósitos de ahorro'), 0)                   as depositos_ahorro,
  coalesce((select k - d from s where c = '2110 Depósitos en cuenta corriente'), 0)         as depositos_corriente,
  coalesce((select k - d from s where c = '2107 Certificados de depósito a término'), 0)    as depositos_cdt,
  coalesce((select d - k from s where c = '1302 Inversiones de tesorería'), 0)              as inversiones,
  coalesce((select d - k from s where c = '1410 Cartera de créditos'), 0)                   as cartera,
  coalesce((select k - d from s where c = '2199 Transferencias en tránsito'), 0)            as en_transito;

-- Brecha de liquidez por bandas de tiempo (flujos contractuales: cuotas por cobrar e inversiones
-- que vencen = entradas; CDT que vencen = salidas).
create or replace view v_brecha_liquidez with (security_invoker = true) as
with flujos as (
  select q.fecha_vencimiento f, q.valor entrada, 0::numeric salida
    from cuotas q join creditos c on c.id = q.credito_id
   where q.estado = 'pendiente' and c.estado = 'desembolsado'
  union all
  select o.fecha_vencimiento, o.monto * power(1 + o.tasa_ea, o.plazo_dias / 365.0), 0
    from operaciones_tesoreria o where o.estado = 'vigente'
  union all
  select d.fecha_vencimiento, 0, d.monto + d.interes_estimado from cdts d where d.estado = 'vigente'
), b as (
  select case when f - current_date <= 30  then 1
              when f - current_date <= 90  then 2
              when f - current_date <= 180 then 3
              when f - current_date <= 365 then 4 else 5 end banda, entrada, salida
  from flujos
)
select n.banda,
       (array['0 a 30 días','31 a 90 días','91 a 180 días','181 a 365 días','Más de 365 días'])[n.banda] as etiqueta,
       round(coalesce(sum(b.entrada), 0), 2) as entradas,
       round(coalesce(sum(b.salida), 0), 2)  as salidas
from generate_series(1, 5) n(banda) left join b on b.banda = n.banda
group by n.banda order by n.banda;

-- =====================================================================
-- 2. PRESUPUESTO (dominio 5)
-- =====================================================================
create table if not exists presupuestos (
  id              uuid primary key default gen_random_uuid(),
  periodo         text not null check (periodo ~ '^\d{4}-\d{2}$'),   -- 'AAAA-MM'
  cuenta_contable text not null,
  rubro           text not null,
  monto_planeado  numeric(18,2) not null check (monto_planeado >= 0),
  definido_por    uuid references auth.users(id),
  updated_at      timestamptz not null default now(),
  unique (periodo, cuenta_contable)
);

create or replace function definir_presupuesto(p_periodo text, p_cuenta text, p_rubro text, p_monto numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  perform exigir_rol('director_financiero','gerente');
  if p_periodo !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Periodo inválido: usa AAAA-MM'; end if;
  if p_monto is null or p_monto < 0 then raise exception 'El monto planeado no puede ser negativo'; end if;
  insert into presupuestos (periodo, cuenta_contable, rubro, monto_planeado, definido_por)
  values (p_periodo, p_cuenta, coalesce(nullif(trim(p_rubro), ''), p_cuenta), p_monto, auth.uid())
  on conflict (periodo, cuenta_contable) do update
     set monto_planeado = excluded.monto_planeado, rubro = excluded.rubro,
         definido_por = excluded.definido_por, updated_at = now()
  returning id into v_id;
  perform _auditar('definir_presupuesto', 'presupuestos', v_id,
                   jsonb_build_object('periodo', p_periodo, 'cuenta', p_cuenta, 'monto', p_monto));
  perform _publicar('PresupuestoDefinido', 'gestion-financiera', v_id,
                    jsonb_build_object('periodo', p_periodo, 'cuenta', p_cuenta, 'monto', p_monto));
  return v_id;
end $$;

-- Planeado vs. ejecutado: el ejecutado sale del libro mayor (movimiento neto del mes según la
-- naturaleza de la cuenta), así el presupuesto queda integrado con la contabilidad.
create or replace view v_ejecucion_presupuestal with (security_invoker = true) as
select p.id, p.periodo, p.cuenta_contable, p.rubro, p.monto_planeado,
       coalesce((select sum(case when left(p.cuenta_contable,1) in ('1','5','6') then a.debito - a.credito
                                 else a.credito - a.debito end)
                   from asientos_contables a
                  where a.cuenta_contable = p.cuenta_contable
                    and to_char(a.created_at, 'YYYY-MM') = p.periodo), 0) as monto_ejecutado
from presupuestos p;

-- =====================================================================
-- 3. CONCILIACIONES (dominio 6)
-- =====================================================================
create table if not exists conciliaciones (
  id                      uuid primary key default gen_random_uuid(),
  estado                  text not null check (estado in ('conciliada','con_diferencias')),
  partidas                int not null,
  partidas_con_diferencia int not null,
  ejecutada_por           uuid references auth.users(id),
  created_at              timestamptz not null default now()
);

create table if not exists conciliacion_partidas (
  id              bigserial primary key,
  conciliacion_id uuid not null references conciliaciones(id) on delete cascade,
  orden           int not null,
  concepto        text not null,
  cuenta_contable text not null,
  saldo_auxiliar  numeric(18,2) not null,
  saldo_contable  numeric(18,2) not null,
  diferencia      numeric(18,2) not null
);

-- Compara cada auxiliar (saldos de cuentas, CDT, cuotas, inversiones) con su cuenta del libro mayor.
create or replace function ejecutar_conciliacion() returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_dif int; v_n int;
begin
  perform exigir_rol('director_financiero','auditor','gerente');
  insert into conciliaciones (estado, partidas, partidas_con_diferencia, ejecutada_por)
  values ('conciliada', 0, 0, auth.uid()) returning id into v_id;

  insert into conciliacion_partidas (conciliacion_id, orden, concepto, cuenta_contable, saldo_auxiliar, saldo_contable, diferencia)
  select v_id, x.orden, x.concepto, x.cuenta, x.aux, x.con, x.aux - x.con
  from (values
    (1, 'Saldos de cuentas de ahorro', '2105 Depósitos de ahorro',
        (select coalesce(sum(saldo),0) from cuentas where tipo = 'ahorro'), saldo_contable('2105 Depósitos de ahorro')),
    (2, 'Saldos de cuentas corrientes', '2110 Depósitos en cuenta corriente',
        (select coalesce(sum(saldo),0) from cuentas where tipo = 'corriente'), saldo_contable('2110 Depósitos en cuenta corriente')),
    (3, 'CDT vigentes', '2107 Certificados de depósito a término',
        (select coalesce(sum(monto),0) from cdts where estado = 'vigente'), saldo_contable('2107 Certificados de depósito a término')),
    (4, 'Capital pendiente de la cartera', '1410 Cartera de créditos',
        (select coalesce(sum(q.capital),0) from cuotas q join creditos c on c.id = q.credito_id
          where q.estado = 'pendiente' and c.estado = 'desembolsado'), saldo_contable('1410 Cartera de créditos')),
    (5, 'Inversiones de tesorería vigentes', '1302 Inversiones de tesorería',
        (select coalesce(sum(monto),0) from operaciones_tesoreria where estado = 'vigente'), saldo_contable('1302 Inversiones de tesorería')),
    (6, 'Transferencias pendientes de abono', '2199 Transferencias en tránsito',
        0::numeric, saldo_contable('2199 Transferencias en tránsito')),
    (7, 'Partida doble: débitos = créditos', 'Libro mayor',
        (select coalesce(sum(debito),0) from asientos_contables), (select coalesce(sum(credito),0) from asientos_contables))
  ) as x(orden, concepto, cuenta, aux, con);

  select count(*), count(*) filter (where abs(diferencia) >= 1) into v_n, v_dif
    from conciliacion_partidas where conciliacion_id = v_id;
  update conciliaciones set partidas = v_n, partidas_con_diferencia = v_dif,
         estado = case when v_dif = 0 then 'conciliada' else 'con_diferencias' end
   where id = v_id;
  perform _auditar('ejecutar_conciliacion', 'conciliaciones', v_id, jsonb_build_object('diferencias', v_dif));
  perform _publicar('ConciliacionEjecutada', 'operaciones', v_id, jsonb_build_object('partidas', v_n, 'diferencias', v_dif));
  return v_id;
end $$;

-- =====================================================================
-- 4. EXPEDIENTES DIGITALES (dominio 3)
-- =====================================================================
create table if not exists documentos_cliente (
  id             uuid primary key default gen_random_uuid(),
  cliente_id     uuid not null references clientes(id),
  tipo           text not null check (tipo in ('cedula','rut','camara_comercio','estados_financieros',
                                               'certificado_ingresos','extracto_bancario','otro')),
  nombre_archivo text not null,
  ruta_storage   text,                -- ruta en el bucket privado "expedientes" (null = verificado en físico)
  tamano_bytes   bigint,
  tipo_mime      text,
  estado         text not null default 'pendiente' check (estado in ('pendiente','verificado','rechazado')),
  nota           text,
  subido_por     uuid references auth.users(id),
  revisado_por   uuid references auth.users(id),
  created_at     timestamptz not null default now()
);
create index if not exists documentos_cliente_cliente_idx on documentos_cliente (cliente_id);

-- Registra un documento ya subido a Storage. El cliente solo puede cargar a su propio expediente.
create or replace function registrar_documento(p_cliente uuid, p_tipo text, p_nombre text,
  p_ruta text default null, p_tamano bigint default null, p_mime text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if rol_actual() is null then raise exception 'No autenticado' using errcode = '42501'; end if;
  if rol_actual() = 'cliente' then
    if p_cliente is distinct from mi_cliente_id() then
      raise exception 'No autorizado: solo puedes cargar documentos a tu expediente' using errcode = '42501';
    end if;
  else
    perform exigir_rol('asesor','gerente','admin_ti');
  end if;
  if p_ruta is not null and split_part(p_ruta, '/', 1) <> p_cliente::text then
    raise exception 'La ruta del archivo no corresponde al expediente del cliente';
  end if;
  insert into documentos_cliente (cliente_id, tipo, nombre_archivo, ruta_storage, tamano_bytes, tipo_mime, subido_por)
  values (p_cliente, p_tipo, p_nombre, p_ruta, p_tamano, p_mime, auth.uid())
  returning id into v_id;
  perform _auditar('registrar_documento', 'documentos_cliente', v_id, jsonb_build_object('cliente', p_cliente, 'tipo', p_tipo));
  perform _publicar('DocumentoCargado', 'clientes', p_cliente, jsonb_build_object('tipo', p_tipo, 'documento', v_id));
  return v_id;
end $$;

create or replace function revisar_documento(p_documento uuid, p_estado text, p_nota text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_cliente uuid;
begin
  perform exigir_rol('asesor','gerente','oficial_riesgos');
  if p_estado not in ('verificado','rechazado') then raise exception 'Estado inválido'; end if;
  update documentos_cliente set estado = p_estado, nota = p_nota, revisado_por = auth.uid()
   where id = p_documento returning cliente_id into v_cliente;
  if not found then raise exception 'Documento inexistente'; end if;
  perform _auditar('revisar_documento', 'documentos_cliente', p_documento, jsonb_build_object('estado', p_estado, 'nota', p_nota));
  perform _publicar('DocumentoRevisado', 'clientes', v_cliente, jsonb_build_object('documento', p_documento, 'estado', p_estado));
end $$;

-- =====================================================================
-- 5. RIESGO OPERACIONAL (dominio 4) — categorías de eventos de pérdida de Basilea II
-- =====================================================================
create table if not exists riesgos_operacionales (
  id               uuid primary key default gen_random_uuid(),
  categoria        text not null check (categoria in ('fraude_interno','fraude_externo','relaciones_laborales',
                     'clientes_productos','danos_activos','fallas_tecnologicas','ejecucion_procesos')),
  proceso          text not null,
  descripcion      text not null,
  probabilidad     int not null check (probabilidad between 1 and 5),
  impacto          int not null check (impacto between 1 and 5),
  perdida_estimada numeric(18,2) not null default 0 check (perdida_estimada >= 0),
  estado           text not null default 'identificado' check (estado in ('identificado','en_mitigacion','mitigado')),
  plan_mitigacion  text,
  reportado_por    uuid references auth.users(id),
  gestionado_por   uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Cualquier empleado reporta un evento o riesgo operacional
create or replace function reportar_riesgo_operacional(p_categoria text, p_proceso text, p_descripcion text,
  p_probabilidad int, p_impacto int, p_perdida numeric default 0)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not es_personal() then raise exception 'No autorizado: solo el personal del banco' using errcode = '42501'; end if;
  insert into riesgos_operacionales (categoria, proceso, descripcion, probabilidad, impacto, perdida_estimada, reportado_por)
  values (p_categoria, p_proceso, p_descripcion, p_probabilidad, p_impacto, coalesce(p_perdida, 0), auth.uid())
  returning id into v_id;
  perform _auditar('reportar_riesgo_operacional', 'riesgos_operacionales', v_id,
                   jsonb_build_object('categoria', p_categoria, 'nivel', p_probabilidad * p_impacto));
  perform _publicar('RiesgoOperacionalReportado', 'riesgos', v_id,
                    jsonb_build_object('categoria', p_categoria, 'nivel', p_probabilidad * p_impacto));
  return v_id;
end $$;

-- El oficial de riesgos (o el gerente) gestiona el plan de mitigación
create or replace function gestionar_riesgo_operacional(p_riesgo uuid, p_estado text, p_plan text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir_rol('oficial_riesgos','gerente');
  if p_estado not in ('identificado','en_mitigacion','mitigado') then raise exception 'Estado inválido'; end if;
  update riesgos_operacionales
     set estado = p_estado, plan_mitigacion = coalesce(nullif(trim(p_plan), ''), plan_mitigacion),
         gestionado_por = auth.uid(), updated_at = now()
   where id = p_riesgo;
  if not found then raise exception 'Riesgo inexistente'; end if;
  perform _auditar('gestionar_riesgo_operacional', 'riesgos_operacionales', p_riesgo, jsonb_build_object('estado', p_estado));
  perform _publicar('RiesgoOperacionalActualizado', 'riesgos', p_riesgo, jsonb_build_object('estado', p_estado));
end $$;

-- =====================================================================
-- 6. MODELOS PREDICTIVOS (dominio 8): variables por crédito para el modelo de PD
-- =====================================================================
create or replace view v_cartera_riesgo with (security_invoker = true) as
select c.id, c.tipo, c.estado, c.monto, c.plazo_meses, c.tasa_mensual, c.cuota_estimada, c.score,
       cl.nombre as titular, cl.tipo as tipo_cliente, cl.ingresos_mensuales,
       coalesce(sum(q.capital) filter (where q.estado = 'pendiente'),
                case when c.estado = 'desembolsado' then 0 else c.monto end) as saldo_capital,
       count(q.*) filter (where q.estado = 'pagada') as cuotas_pagadas,
       count(q.*) filter (where q.estado = 'pendiente' and q.fecha_vencimiento < current_date) as cuotas_vencidas,
       coalesce(current_date - min(q.fecha_vencimiento) filter (where q.estado = 'pendiente' and q.fecha_vencimiento < current_date), 0) as dias_mora
from creditos c join clientes cl on cl.id = c.cliente_id
left join cuotas q on q.credito_id = c.id
where c.estado in ('solicitado','aprobado','desembolsado')
group by c.id, cl.id;

-- =====================================================================
-- 7. SEGURIDAD: RLS (solo lectura) y permisos de ejecución
-- =====================================================================
alter table operaciones_tesoreria  enable row level security;
alter table presupuestos           enable row level security;
alter table conciliaciones         enable row level security;
alter table conciliacion_partidas  enable row level security;
alter table documentos_cliente     enable row level security;
alter table riesgos_operacionales  enable row level security;

drop policy if exists tesoreria_lectura on operaciones_tesoreria;
create policy tesoreria_lectura on operaciones_tesoreria for select to authenticated
  using (rol_actual() in ('director_financiero','gerente','auditor'));
drop policy if exists presupuestos_lectura on presupuestos;
create policy presupuestos_lectura on presupuestos for select to authenticated
  using (rol_actual() in ('director_financiero','gerente','auditor'));
drop policy if exists conciliaciones_lectura on conciliaciones;
create policy conciliaciones_lectura on conciliaciones for select to authenticated
  using (rol_actual() in ('director_financiero','gerente','auditor'));
drop policy if exists conciliacion_partidas_lectura on conciliacion_partidas;
create policy conciliacion_partidas_lectura on conciliacion_partidas for select to authenticated
  using (rol_actual() in ('director_financiero','gerente','auditor'));
drop policy if exists documentos_lectura on documentos_cliente;
create policy documentos_lectura on documentos_cliente for select to authenticated
  using (es_personal() or cliente_id = mi_cliente_id());
drop policy if exists riesgos_op_lectura on riesgos_operacionales;
create policy riesgos_op_lectura on riesgos_operacionales for select to authenticated
  using (es_personal());

-- La tesorería ve el libro mayor (asientos) para calcular la posición de liquidez
-- (la política de 03 ya incluye director_financiero, gerente, auditor y admin_ti).

revoke execute on function saldo_contable, encaje_requerido, _asiento_tesoreria, invertir_excedentes,
  redimir_inversion, definir_presupuesto, ejecutar_conciliacion, registrar_documento, revisar_documento,
  reportar_riesgo_operacional, gestionar_riesgo_operacional from public, anon;
grant execute on function saldo_contable, encaje_requerido, invertir_excedentes, redimir_inversion,
  definir_presupuesto, ejecutar_conciliacion, registrar_documento, revisar_documento,
  reportar_riesgo_operacional, gestionar_riesgo_operacional to authenticated;

-- Supabase Storage: bucket privado "expedientes". Cada archivo va en la carpeta <cliente_id>/…
-- El personal ve todos los expedientes; el cliente solo su carpeta. (Se omite fuera de Supabase.)
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('expedientes', 'expedientes', false, 5242880,
          array['application/pdf','image/png','image/jpeg','image/webp'])
  on conflict (id) do nothing;

  execute 'drop policy if exists expedientes_leer on storage.objects';
  execute 'drop policy if exists expedientes_subir on storage.objects';
  execute $p$create policy expedientes_leer on storage.objects for select to authenticated
    using (bucket_id = 'expedientes' and (public.es_personal() or (storage.foldername(name))[1] = public.mi_cliente_id()::text))$p$;
  execute $p$create policy expedientes_subir on storage.objects for insert to authenticated
    with check (bucket_id = 'expedientes' and (public.rol_actual() in ('asesor','gerente','admin_ti')
                or (storage.foldername(name))[1] = public.mi_cliente_id()::text))$p$;
exception when insufficient_privilege then
  -- Si el rol del SQL Editor no puede crear políticas en storage.objects, el resto del script sigue:
  -- las dos políticas se crean en Storage → Policies con las mismas expresiones.
  raise notice 'Sin permiso para crear las políticas de Storage: créalas en el panel (%).', sqlerrm;
end $$;

-- =====================================================================
-- 8. DATOS DE DEMOSTRACIÓN (solo la primera vez), por las mismas funciones RPC
-- =====================================================================
create or replace function pg_temp.como(p_email text) returns void language plpgsql as $$
declare v_id uuid;
begin
  select id into v_id from perfiles where email = p_email;
  if v_id is null then raise exception 'No existe el usuario demo %', p_email; end if;
  perform set_config('request.jwt.claim.sub', v_id::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_id, 'role', 'authenticated')::text, true);
end $$;

do $$
declare
  v_periodo text := to_char(current_date, 'YYYY-MM');
  v_ana uuid; v_emp uuid; v_doc uuid; v_riesgo uuid; v_exc numeric;
begin
  if exists (select 1 from presupuestos) then
    raise notice 'Los datos de demostración de 08 ya están cargados.';
    return;
  end if;
  select id into v_ana from clientes where documento = '1001';
  select id into v_emp from clientes where documento = '900100200';

  -- Presupuesto del mes (director financiero)
  perform pg_temp.como('director@demo.test');
  perform definir_presupuesto(v_periodo, '2105 Depósitos de ahorro',               'Captación en ahorro',      90000000);
  perform definir_presupuesto(v_periodo, '2110 Depósitos en cuenta corriente',     'Captación en corriente',   25000000);
  perform definir_presupuesto(v_periodo, '2107 Certificados de depósito a término','Captación en CDT',         10000000);
  perform definir_presupuesto(v_periodo, '1410 Cartera de créditos',               'Colocación de cartera',    12000000);
  perform definir_presupuesto(v_periodo, '4102 Ingresos por intereses',            'Ingresos por intereses',     250000);

  -- Tesorería: invierte en TES una parte del excedente sobre el encaje
  v_exc := saldo_contable('1105 Caja') - encaje_requerido();
  if v_exc > 1000000 then
    perform invertir_excedentes('TES clase B 2027', round(v_exc * 0.4, -5), 0.0950, 365);
  end if;

  -- Expedientes digitales: documentos verificados en oficina (sin archivo) y uno pendiente
  perform pg_temp.como('asesor@demo.test');
  v_doc := registrar_documento(v_ana, 'cedula', 'Cédula de ciudadanía (verificada en oficina)');
  perform revisar_documento(v_doc, 'verificado', 'Original cotejado en la oficina principal');
  v_doc := registrar_documento(v_emp, 'rut', 'RUT Comercializadora Andina (verificado en oficina)');
  perform revisar_documento(v_doc, 'verificado', 'RUT vigente');
  perform registrar_documento(v_emp, 'camara_comercio', 'Certificado de Cámara de Comercio (pendiente de revisión)');

  -- Riesgo operacional: eventos reportados por el personal y gestionados por riesgos
  perform pg_temp.como('cajero@demo.test');
  perform reportar_riesgo_operacional('ejecucion_procesos', 'Caja · oficina principal',
    'Descuadre de caja al cierre por error de digitación en un depósito', 3, 2, 350000);
  perform pg_temp.como('admin@demo.test');
  v_riesgo := reportar_riesgo_operacional('fallas_tecnologicas', 'Canal móvil',
    'Intermitencia del canal móvil durante 40 minutos por saturación del proveedor', 2, 4, 2500000);
  perform pg_temp.como('seguridad@demo.test');
  perform reportar_riesgo_operacional('fraude_externo', 'Canal web',
    'Intentos de phishing suplantando el portal del banco', 4, 4, 8000000);
  perform pg_temp.como('riesgos@demo.test');
  perform gestionar_riesgo_operacional(v_riesgo, 'en_mitigacion',
    'Activar proveedor alterno y monitoreo de disponibilidad con alertas');

  -- Conciliación inicial (auditor)
  perform pg_temp.como('auditor@demo.test');
  perform ejecutar_conciliacion();

  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Verificación
select (select count(*) from presupuestos)              as presupuestos,
       (select count(*) from operaciones_tesoreria)     as inversiones,
       (select estado from conciliaciones order by created_at desc limit 1) as ultima_conciliacion,
       (select count(*) from documentos_cliente)        as documentos,
       (select count(*) from riesgos_operacionales)     as riesgos_operacionales,
       (select sum(debito) = sum(credito) from asientos_contables) as partida_doble,
       (select count(*) from pg_policies where policyname like 'expedientes_%') as politicas_storage;

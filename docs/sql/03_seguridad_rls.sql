-- =====================================================================
-- ERP Bancario Integral Cloud — 03 SEGURIDAD (IAM + Row Level Security, Zero Trust)
-- Lectura: según rol. Escritura: SOLO a través de las funciones RPC de 02_funciones.sql
-- (no se crean políticas INSERT/UPDATE/DELETE, por eso el cliente no puede escribir directo).
-- =====================================================================

alter table oficinas           enable row level security;
alter table canales            enable row level security;
alter table clientes           enable row level security;
alter table perfiles           enable row level security;
alter table cuentas            enable row level security;
alter table cdts               enable row level security;
alter table creditos           enable row level security;
alter table cuotas             enable row level security;
alter table transacciones      enable row level security;
alter table asientos_contables enable row level security;
alter table alertas_riesgo     enable row level security;
alter table eventos            enable row level security;
alter table auditoria          enable row level security;

-- Catálogos: cualquier usuario autenticado
create policy oficinas_lectura on oficinas for select to authenticated using (true);
create policy canales_lectura  on canales  for select to authenticated using (true);

-- Perfiles: el propio, o personal del banco
create policy perfiles_lectura on perfiles for select to authenticated
  using (id = auth.uid() or es_personal());

-- Datos del cliente: personal del banco ve todo; el cliente solo lo suyo
create policy clientes_lectura on clientes for select to authenticated
  using (es_personal() or id = mi_cliente_id());
create policy cuentas_lectura on cuentas for select to authenticated
  using (es_personal() or cliente_id = mi_cliente_id());
create policy cdts_lectura on cdts for select to authenticated
  using (es_personal() or cliente_id = mi_cliente_id());
create policy creditos_lectura on creditos for select to authenticated
  using (es_personal() or cliente_id = mi_cliente_id());
create policy cuotas_lectura on cuotas for select to authenticated
  using (es_personal() or exists (select 1 from creditos c where c.id = credito_id and c.cliente_id = mi_cliente_id()));
create policy transacciones_lectura on transacciones for select to authenticated
  using (es_personal() or exists (select 1 from cuentas c where c.id = cuenta_id and c.cliente_id = mi_cliente_id()));

-- Contabilidad: gestión financiera, auditoría y gerencia
create policy asientos_lectura on asientos_contables for select to authenticated
  using (rol_actual() in ('director_financiero','auditor','gerente','admin_ti'));

-- Riesgos
create policy alertas_lectura on alertas_riesgo for select to authenticated
  using (rol_actual() in ('oficial_riesgos','auditor','gerente','oficial_seguridad'));

-- Eventos (stream) y auditoría
create policy eventos_lectura on eventos for select to authenticated using (es_personal());
create policy auditoria_lectura on auditoria for select to authenticated
  using (rol_actual() in ('auditor','admin_ti','oficial_seguridad','gerente','director_financiero'));

-- Event Streaming en vivo: publicar la tabla eventos en Supabase Realtime
alter publication supabase_realtime add table eventos;

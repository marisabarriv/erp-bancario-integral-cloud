-- =====================================================================
-- ERP Bancario Integral Cloud — 01 ESQUEMA (Capa 1: Entidades persistidas)
-- Ejecutar en Supabase > SQL Editor, en orden: 01, 02, 03, 04.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Tipos -----------------------------------------------------
create type rol_usuario as enum (
  'cliente','asesor','cajero','analista_credito','gerente','director_financiero',
  'oficial_riesgos','oficial_seguridad','auditor','admin_ti');
create type tipo_cliente   as enum ('persona','empresa');
create type estado_kyc     as enum ('pendiente','aprobado','rechazado');
create type tipo_cuenta    as enum ('ahorro','corriente');
create type estado_cuenta  as enum ('activa','bloqueada','cancelada');
create type tipo_credito   as enum ('hipotecario','vehicular','educativo','libre_inversion');
create type estado_credito as enum ('solicitado','aprobado','rechazado','desembolsado','pagado');
create type estado_cuota   as enum ('pendiente','pagada');
create type canal_tipo     as enum ('oficina','web','movil','corporativo');
create type tipo_trx       as enum ('deposito','retiro','transferencia_salida','transferencia_entrada',
                                    'desembolso','pago_cuota','apertura_cdt');
create type estado_trx     as enum ('registrada','validada','rechazada','contabilizada');

-- ---------- Organización ---------------------------------------------
create table oficinas (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null,
  ciudad     text not null,
  created_at timestamptz not null default now()
);

create table canales (
  canal  canal_tipo primary key,
  activo boolean not null default true,
  descripcion text
);

-- ---------- Clientes (dominio 3) -------------------------------------
create table clientes (
  id         uuid primary key default gen_random_uuid(),
  tipo       tipo_cliente not null,
  documento  text not null unique,
  nombre     text not null,
  email      text,
  telefono   text,
  ingresos_mensuales numeric(18,2) not null default 0 check (ingresos_mensuales >= 0),
  kyc_estado estado_kyc not null default 'pendiente',
  creado_por uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- ---------- Usuarios y roles (dominio 9 · IAM) ------------------------
create table perfiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  nombre     text not null,
  rol        rol_usuario not null default 'cliente',
  cliente_id uuid references clientes(id),
  oficina_id uuid references oficinas(id),
  created_at timestamptz not null default now()
);

-- ---------- Captación (dominio 1) ------------------------------------
create table cuentas (
  id         uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes(id),
  tipo       tipo_cuenta not null,
  numero     text not null unique,
  saldo      numeric(18,2) not null default 0 check (saldo >= 0),   -- RN-01
  tasa_ea    numeric(6,4) not null default 0.0100,
  estado     estado_cuenta not null default 'activa',
  oficina_id uuid references oficinas(id),
  created_at timestamptz not null default now()
);

create table cdts (
  id                uuid primary key default gen_random_uuid(),
  cliente_id        uuid not null references clientes(id),
  cuenta_origen_id  uuid not null references cuentas(id),
  monto             numeric(18,2) not null check (monto > 0),
  tasa_ea           numeric(6,4) not null,
  plazo_dias        int not null check (plazo_dias in (90,180,360,540)),
  fecha_inicio      date not null default current_date,
  fecha_vencimiento date not null,
  interes_estimado  numeric(18,2) not null,
  estado            text not null default 'vigente',
  created_at        timestamptz not null default now()
);

-- ---------- Colocación (dominio 2) -----------------------------------
create table creditos (
  id                   uuid primary key default gen_random_uuid(),
  cliente_id           uuid not null references clientes(id),
  tipo                 tipo_credito not null,
  monto                numeric(18,2) not null check (monto > 0),
  plazo_meses          int not null check (plazo_meses between 6 and 360),
  tasa_mensual         numeric(6,4) not null,
  cuota_estimada       numeric(18,2),
  cuenta_desembolso_id uuid not null references cuentas(id),
  estado               estado_credito not null default 'solicitado',
  score                int,
  observacion          text,
  evaluado_por         uuid references auth.users(id),
  created_at           timestamptz not null default now()
);

create table cuotas (
  id                uuid primary key default gen_random_uuid(),
  credito_id        uuid not null references creditos(id) on delete cascade,
  numero            int not null,
  fecha_vencimiento date not null,
  capital           numeric(18,2) not null,
  interes           numeric(18,2) not null,
  valor             numeric(18,2) not null,
  saldo_despues     numeric(18,2) not null,
  estado            estado_cuota not null default 'pendiente',
  pagada_en         timestamptz,
  unique (credito_id, numero)
);

-- ---------- Operaciones (dominio 6) ----------------------------------
create table transacciones (
  id               uuid primary key default gen_random_uuid(),
  cuenta_id        uuid not null references cuentas(id),
  tipo             tipo_trx not null,
  monto            numeric(18,2) not null,
  canal            canal_tipo not null,
  estado           estado_trx not null default 'registrada',
  motivo_rechazo   text,
  saldo_resultante numeric(18,2),
  referencia       jsonb not null default '{}'::jsonb,
  creada_por       uuid references auth.users(id),
  created_at       timestamptz not null default now()
);

-- ---------- Gestión financiera (dominio 5) ---------------------------
create table asientos_contables (
  id              bigserial primary key,
  transaccion_id  uuid not null references transacciones(id),
  cuenta_contable text not null,          -- ej. '1105 Caja', '2105 Depósitos de ahorro'
  debito          numeric(18,2) not null default 0,
  credito         numeric(18,2) not null default 0,
  descripcion     text,
  created_at      timestamptz not null default now()
);

-- ---------- Riesgos (dominio 4) ---------------------------------------
create table alertas_riesgo (
  id             uuid primary key default gen_random_uuid(),
  transaccion_id uuid references transacciones(id),
  tipo           text not null check (tipo in ('aml','fraude')),
  nivel          text not null check (nivel in ('bajo','medio','alto')),
  descripcion    text not null,
  estado         text not null default 'abierta' check (estado in ('abierta','cerrada')),
  nota_cierre    text,
  created_at     timestamptz not null default now()
);

-- ---------- Integración y auditoría (dominio 9) -----------------------
-- Event Streaming simulado con patrón outbox (+ Supabase Realtime)
create table eventos (
  id          bigserial primary key,
  tipo        text not null,              -- CuentaAbierta, CreditoAprobado, TransaccionRegistrada…
  dominio     text not null,              -- captacion, colocacion, clientes, operaciones…
  entidad_id  uuid,
  payload     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create table auditoria (
  id          bigserial primary key,
  usuario_id  uuid,
  rol         text,
  accion      text not null,
  entidad     text not null,
  entidad_id  uuid,
  detalle     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- ---------- Índices ---------------------------------------------------
create index on cuentas (cliente_id);
create index on cdts (cliente_id);
create index on creditos (cliente_id);
create index on creditos (estado);
create index on cuotas (credito_id);
create index on transacciones (cuenta_id, created_at desc);
create index on transacciones (created_at desc);
create index on asientos_contables (transaccion_id);
create index on alertas_riesgo (estado);
create index on eventos (created_at desc);
create index on auditoria (created_at desc);

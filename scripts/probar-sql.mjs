// Banco de pruebas del SQL del ERP en PGlite (PostgreSQL embebido) con un simulador mÃ­nimo de Supabase.
// Uso: npm run test:sql  (o: node scripts/probar-sql.mjs docs/sql)
// Ejecuta los scripts 01 a 05 en PostgreSQL embebido (PGlite) y prueba los casos de uso por rol.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'docs/sql';
const db = new PGlite();

const PRELUDE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth;
grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
create publication supabase_realtime;
`;

let pass = 0, fail = 0;
const ok = (cond, msg, extra) => {
  if (cond) { pass++; console.log('  PASS', msg); }
  else { fail++; console.log('  FAIL', msg, extra !== undefined ? JSON.stringify(extra) : ''); }
};

async function q(sql, params) { return (await db.query(sql, params)).rows; }

async function as(uid, fn) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? '']);
  await db.exec(uid ? 'set role authenticated' : 'set role anon');
  try { return await fn(); } finally { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', '', false)`); }
}
async function expectError(promise, pattern, msg) {
  try { await promise; ok(false, msg + ' (no lanzÃ³ error)'); }
  catch (e) { ok(pattern.test(e.message) || pattern.test(e.code ?? ''), msg, { message: e.message, code: e.code }); return e; }
}

// 1) Cargar scripts
await db.exec(PRELUDE);
for (const f of ['01_esquema.sql', '02_funciones.sql', '03_seguridad_rls.sql', '04_datos_demo.sql', '05_correcciones.sql']) {
  const p = join(dir, f);
  if (!existsSync(p)) { console.log('(sin', f + ')'); continue; }
  let sql = readFileSync(p, 'utf8');
  sql = sql.replace(/create extension if not exists pgcrypto;/i, '-- pgcrypto omitido en PGlite');
  try { await db.exec(sql); console.log('OK  ', f); }
  catch (e) { console.log('ERROR en', f, 'â†’', e.message); process.exit(1); }
}

// 2) Usuarios demo (el trigger crea los perfiles) y roles del 04
const emails = ['cliente', 'asesor', 'cajero', 'analista', 'gerente', 'director', 'riesgos', 'seguridad', 'auditor', 'admin'];
const U = {};
for (const e of emails) U[e] = (await q(`insert into auth.users (email) values ($1) returning id`, [e + '@demo.test']))[0].id;
const demo = readFileSync(join(dir, '04_datos_demo.sql'), 'utf8').split('\n')
  .filter(l => /^-- (update perfiles|  where email)/.test(l)).map(l => l.replace(/^-- /, '')).join('\n');
await db.exec(demo);
console.log('\nPerfiles:', (await q(`select email, rol, cliente_id is not null as vinculado from perfiles order by email`)).map(r => `${r.email}=${r.rol}${r.vinculado ? '*' : ''}`).join(', '));

const ana = (await q(`select id from clientes where documento='1001'`))[0].id;
const ctaAna = (await q(`select id from cuentas where cliente_id=$1`, [ana]))[0].id;

console.log('\n== UC-001 / UC-002 asesor');
const pedro = await as(U.asesor, async () => (await q(`select registrar_cliente('persona','2001','Pedro Demo','pedro@demo.test',null,5000000) as id`))[0].id);
ok(!!pedro, 'registrar_cliente devuelve id');
await expectError(as(U.asesor, () => q(`select registrar_cliente('persona','2001','Duplicado')`)), /23505|duplicate/, 'documento duplicado da error 23505');
await expectError(as(U.asesor, () => q(`select abrir_cuenta($1,'ahorro')`, [pedro])), /KYC/, 'sin KYC no se abre cuenta (RN-02)');
await as(U.asesor, () => q(`select actualizar_kyc($1,'aprobado')`, [pedro]));
ok((await q(`select count(*)::int n from eventos where tipo='ClienteVinculado' and entidad_id=$1`, [pedro]))[0].n === 1, 'evento ClienteVinculado');
const ctaPedro = await as(U.asesor, async () => (await q(`select abrir_cuenta($1,'ahorro') as id`, [pedro]))[0].id);
ok(!!ctaPedro, 'abrir_cuenta ahorro');
const cte = await as(U.asesor, async () => (await q(`select abrir_cuenta($1,'corriente') as id`, [pedro]))[0].id);
ok((await q(`select numero from cuentas where id=$1`, [cte]))[0].numero.startsWith('60'), 'cuenta corriente empieza por 60');
await expectError(as(U.cajero, () => q(`select registrar_cliente('persona','2002','X')`)), /No autorizado/, 'cajero no registra clientes');

console.log('\n== UC-010 cajero');
let r = await as(U.cajero, async () => (await q(`select registrar_operacion($1,'deposito',2000000,'oficina') r`, [ctaPedro]))[0].r);
ok(r.estado === 'contabilizada' && Number(r.saldo) === 2000000, 'depÃ³sito 2M contabilizado', r);
r = await as(U.cajero, async () => (await q(`select registrar_operacion($1,'retiro',5000000,'oficina') r`, [ctaPedro]))[0].r);
ok(r.estado === 'rechazada' && r.motivo === 'Saldo insuficiente', 'retiro sin saldo rechazado', r);
ok((await q(`select count(*)::int n from auditoria where accion='operacion_rechazada' and entidad_id=$1`, [r.transaccion_id]))[0].n === 1, 'el rechazo queda auditado');
r = await as(U.cajero, async () => (await q(`select registrar_operacion($1,'deposito',15000000,'oficina') r`, [ctaPedro]))[0].r);
ok(r.estado === 'contabilizada', 'depÃ³sito 15M contabilizado');
ok((await q(`select nivel from alertas_riesgo where transaccion_id=$1`, [r.transaccion_id]))[0]?.nivel === 'medio', 'alerta AML medio por >= 10M');
r = await as(U.cajero, async () => (await q(`select registrar_operacion($1,'deposito',150000000,'oficina') r`, [ctaPedro]))[0].r);
ok(r.estado === 'rechazada' && /AML/.test(r.motivo), 'depÃ³sito 150M retenido por AML alto', r);
await expectError(as(U.cajero, () => q(`insert into transacciones (cuenta_id,tipo,monto,canal) values ($1,'deposito',1,'web')`, [ctaPedro])), /row-level security|permission/, 'INSERT directo bloqueado por RLS');

console.log('\n== RLS cliente');
const vis = await as(U.cliente, () => q(`select cliente_id from cuentas`));
ok(vis.length > 0 && vis.every(x => x.cliente_id === ana), 'el cliente solo ve sus cuentas', vis.length);
await expectError(as(U.cliente, () => q(`select registrar_operacion($1,'retiro',1000,'web')`, [ctaPedro])), /No autorizado/, 'cliente no opera cuentas ajenas');
const anon = await as(null, () => q(`select count(*)::int n from cuentas`));
ok(anon[0].n === 0, 'anon no ve cuentas');
await expectError(as(null, () => q(`select registrar_operacion($1,'deposito',1000,'web')`, [ctaPedro])), /permission denied/, 'anon no puede ejecutar RPC');

console.log('\n== CrÃ©dito de punta a punta (UC-006 a UC-010)');
const cred = await as(U.cliente, async () => (await q(`select solicitar_credito($1,'libre_inversion',10000000,24,$2) id`, [ana, ctaAna]))[0].id);
const c0 = (await q(`select estado, cuota_estimada from creditos where id=$1`, [cred]))[0];
ok(c0.estado === 'solicitado', 'crÃ©dito solicitado; cuota estimada ' + c0.cuota_estimada);
const score = await as(U.analista, async () => (await q(`select score_credito($1) s`, [cred]))[0].s);
ok(score >= 600, 'score >= 600: ' + score);
r = await as(U.analista, async () => (await q(`select evaluar_credito($1,'aprobar','ok') r`, [cred]))[0].r);
ok(r.estado === 'aprobar', 'evaluar_credito aprueba', r);
await expectError(as(U.cliente, () => q(`select desembolsar_credito($1,'oficina')`, [cred])), /No autorizado/, 'el cliente no desembolsa');
const saldoAntes = Number((await q(`select saldo from cuentas where id=$1`, [ctaAna]))[0].saldo);
r = await as(U.cajero, async () => (await q(`select desembolsar_credito($1,'oficina') r`, [cred]))[0].r);
ok(r.estado === 'contabilizada', 'desembolso contabilizado', r);
const cu = (await q(`select count(*)::int n, sum(capital)::numeric s from cuotas where credito_id=$1`, [cred]))[0];
ok(cu.n === 24 && Number(cu.s) === 10000000, `24 cuotas y suma de capital = monto (${cu.s})`);
ok(Number((await q(`select saldo from cuentas where id=$1`, [ctaAna]))[0].saldo) === saldoAntes + 10000000, 'abono en la cuenta');
const cuota1 = (await q(`select id, valor from cuotas where credito_id=$1 and numero=1`, [cred]))[0];
r = await as(U.cliente, async () => (await q(`select pagar_cuota($1,$2,'web') r`, [cuota1.id, ctaAna]))[0].r);
ok(r.estado === 'contabilizada', 'pago de cuota 1', r);
ok((await q(`select estado from cuotas where id=$1`, [cuota1.id]))[0].estado === 'pagada', 'cuota queda pagada');
ok((await q(`select count(*)::int n from eventos where tipo='PagoRecaudoRegistrado'`))[0].n === 1, 'evento PagoRecaudoRegistrado');
const cuotasCliente = await as(U.cliente, () => q(`select count(*)::int n from cuotas`));
ok(cuotasCliente[0].n === 24, 'el cliente ve sus cuotas');

console.log('\n== CDT, transferencia y canales');
r = await as(U.cliente, async () => (await q(`select constituir_cdt($1,1000000,0.11,180,'web') r`, [ctaAna]))[0].r);
ok(r.estado === 'contabilizada' && r.cdt_id, 'CDT constituido, interÃ©s ' + r.interes_estimado, r);
r = await as(U.cliente, async () => (await q(`select transferir($1,$2,500000,'movil') r`, [ctaAna, ctaPedro]))[0].r);
ok(r.estado === 'contabilizada', 'transferencia cliente â†’ otra cuenta', r);
await as(U.admin, () => q(`select cambiar_canal('movil', false)`));
r = await as(U.cajero, async () => (await q(`select registrar_operacion($1,'deposito',1000,'movil') r`, [ctaPedro]))[0].r);
ok(r.estado === 'rechazada' && r.motivo === 'Canal movil inactivo', 'canal inactivo rechaza (RN-08)', r);
await as(U.admin, () => q(`select cambiar_canal('movil', true)`));

console.log('\n== Fraude: mÃ¡s de 5 operaciones en 10 minutos');
for (let i = 0; i < 6; i++) await as(U.cajero, () => q(`select registrar_operacion($1,'deposito',1000,'oficina')`, [cte]));
ok((await q(`select count(*)::int n from alertas_riesgo a join transacciones t on t.id=a.transaccion_id where a.tipo='fraude' and t.cuenta_id=$1`, [cte]))[0].n >= 1, 'alerta de fraude generada');

console.log('\n== Contabilidad, BI, auditorÃ­a, riesgos, IAM');
const bal = await as(U.director, () => q(`select sum(debitos)::numeric d, sum(creditos)::numeric c from v_balance_contable`));
ok(Number(bal[0].d) === Number(bal[0].c) && Number(bal[0].d) > 0, `dÃ©bitos = crÃ©ditos (${bal[0].d})`);
await expectError(as(U.cajero, async () => { const x = await q(`select count(*)::int n from asientos_contables`); if (x[0].n === 0) throw new Error('row-level security: 0 filas'); return x; }), /row-level security/, 'cajero no ve asientos');
const k = await as(U.director, () => q(`select * from v_kpis`));
ok(Number(k[0].captacion_cuentas) > 0 && Number(k[0].cartera_vigente) > 0, 'v_kpis con datos', k[0]);
const kc = await as(U.cliente, () => q(`select clientes from v_kpis`));
ok(Number(kc[0].clientes) === 1, 'v_kpis del cliente solo cuenta lo suyo');
for (const v of ['v_operaciones_por_canal', 'v_operaciones_por_dia', 'v_creditos_por_linea', 'v_informe_regulatorio']) {
  const rows = await as(U.director, () => q(`select * from ${v}`));
  ok(rows.length > 0, v + ' devuelve filas (' + rows.length + ')');
}
const aud = await as(U.auditor, () => q(`select count(*)::int n from auditoria`));
ok(aud[0].n > 10, 'auditor ve la bitÃ¡cora (' + aud[0].n + ')');
const audCaj = await as(U.cajero, () => q(`select count(*)::int n from auditoria`));
ok(audCaj[0].n === 0, 'cajero no ve la auditorÃ­a');
const al = await as(U.riesgos, () => q(`select id from alertas_riesgo where estado='abierta' limit 1`));
await as(U.riesgos, () => q(`select cerrar_alerta($1,'revisada')`, [al[0].id]));
ok((await q(`select estado from alertas_riesgo where id=$1`, [al[0].id]))[0].estado === 'cerrada', 'cerrar_alerta');
await as(U.seguridad, () => q(`select asignar_rol($1,'gerente')`, [U.gerente]));
await expectError(as(U.cajero, () => q(`select asignar_rol($1,'admin_ti')`, [U.cajero])), /No autorizado/, 'cajero no asigna roles');
const ev = await as(U.auditor, () => q(`select tipo, count(*)::int n from eventos group by tipo order by tipo`));
console.log('  eventos:', ev.map(e => `${e.tipo}=${e.n}`).join(', '));

console.log('\n== Casos borde de seguridad');
const nuevo = (await q(`insert into auth.users (email) values ('nuevo@demo.test') returning id`))[0].id;
try {
  const id = await as(nuevo, async () => (await q(`select abrir_cuenta($1,'ahorro') id`, [pedro]))[0].id);
  ok(false, 'usuario sin cliente vinculado NO deberÃ­a abrir cuenta a otro cliente', { cuentaCreada: id });
} catch (e) { ok(/No autorizado/.test(e.message), 'usuario sin cliente vinculado no abre cuentas ajenas', e.message); }

if (existsSync(join(dir, '05_correcciones.sql'))) {
  console.log('\n== 05_correcciones');
  const numPedro = (await q(`select numero from cuentas where id=$1`, [ctaPedro]))[0].numero;
  const found = await as(U.cliente, async () => (await q(`select * from buscar_cuenta_destino($1)`, [numPedro])));
  ok(found.length === 1 && found[0].id === ctaPedro, 'buscar_cuenta_destino por nÃºmero', found);
  const none = await as(U.cliente, async () => (await q(`select * from buscar_cuenta_destino('0000')`)));
  ok(none.length === 0, 'buscar_cuenta_destino inexistente â†’ 0 filas');
  await as(U.asesor, () => q(`select actualizar_cliente($1,'Pedro Demo Editado','p2@demo.test','300',7000000)`, [pedro]));
  ok((await q(`select nombre from clientes where id=$1`, [pedro]))[0].nombre === 'Pedro Demo Editado', 'actualizar_cliente');
  await expectError(as(U.cliente, () => q(`select actualizar_cliente($1,'x',null,null,0)`, [pedro])), /No autorizado/, 'cliente no edita clientes');
  await expectError(as(nuevo, () => q(`select solicitar_credito($1,'educativo',1000000,12,$2)`, [pedro, ctaPedro])), /No autorizado/, 'usuario sin cliente no solicita crÃ©dito ajeno');
}

if (existsSync(join(dir, '08_subdominios.sql'))) {
  console.log('\n== 08_subdominios (tesorería, presupuesto, conciliaciones, expedientes, riesgo operacional)');
  const s08 = readFileSync(join(dir, '08_subdominios.sql'), 'utf8');
  try { await db.exec(s08); ok(true, '08_subdominios.sql se ejecuta (incluye sus datos demo)'); }
  catch (e) { ok(false, '08_subdominios.sql se ejecuta', e.message); }
  await db.exec(s08); ok(true, '08 es re-ejecutable sin duplicar datos');
  ok((await q(`select count(*)::int n from presupuestos`))[0].n === 5, 'presupuesto del mes con 5 rubros');

  // Presupuesto
  const ej = await as(U.director, () => q(`select * from v_ejecucion_presupuestal`));
  ok(ej.length === 5 && ej.some(r => Number(r.monto_ejecutado) > 0), 'director ve planeado vs. ejecutado', ej.map(r => [r.rubro, r.monto_ejecutado]));
  ok((await as(U.cajero, () => q(`select * from v_ejecucion_presupuestal`))).length === 0, 'cajero no ve el presupuesto');
  await expectError(as(U.cajero, () => q(`select definir_presupuesto('2026-12','1105 Caja','Caja',1)`)), /No autorizado/, 'cajero no define presupuesto');
  await expectError(as(U.director, () => q(`select definir_presupuesto('2026-13','1105 Caja','Caja',1)`)), /Periodo inv/, 'periodo inválido rechazado');

  // Tesorería
  const t = (await as(U.director, () => q(`select v.*, encaje_requerido() encaje from v_tesoreria v`)))[0];
  ok(Number(t.inversiones) > 0 && Number(t.caja) >= Number(t.encaje), `tesorería: caja ${t.caja} ≥ encaje ${t.encaje}, inversiones ${t.inversiones}`);
  await expectError(as(U.director, () => q(`select invertir_excedentes('TES', $1, 0.09, 365)`, [Number(t.caja)])), /Excede el excedente/, 'no se invierte por debajo del encaje (RN-T1)');
  await expectError(as(U.cajero, () => q(`select invertir_excedentes('TES', 1000, 0.09, 365)`)), /No autorizado/, 'cajero no invierte excedentes');
  const brecha = await as(U.director, () => q(`select * from v_brecha_liquidez`));
  ok(brecha.length === 5 && brecha.some(b => Number(b.entradas) > 0) && brecha.some(b => Number(b.salidas) > 0), 'brecha de liquidez por 5 bandas');
  const inv = (await as(U.director, () => q(`select id from operaciones_tesoreria where estado='vigente' limit 1`)))[0].id;
  await as(U.gerente, () => q(`select redimir_inversion($1)`, [inv]));
  ok((await q(`select estado from operaciones_tesoreria where id=$1`, [inv]))[0].estado === 'redimida', 'gerente redime la inversión');
  await expectError(as(U.gerente, () => q(`select redimir_inversion($1)`, [inv])), /ya fue redimida/, 'no se redime dos veces');

  // Conciliaciones
  ok((await q(`select estado from conciliaciones order by created_at limit 1`))[0].estado === 'conciliada', 'conciliación demo: auxiliares = libro mayor');
  const conc = await as(U.auditor, async () => (await q(`select ejecutar_conciliacion() id`))[0].id);
  const part = await as(U.auditor, () => q(`select concepto, diferencia from conciliacion_partidas where conciliacion_id=$1`, [conc]));
  ok(part.length === 7 && part.every(p => Math.abs(Number(p.diferencia)) < 1), 'conciliación tras todas las pruebas: 7 partidas sin diferencia', part.filter(p => Number(p.diferencia)));
  await expectError(as(U.cajero, () => q(`select ejecutar_conciliacion()`)), /No autorizado/, 'cajero no ejecuta conciliaciones');
  ok((await as(U.cajero, () => q(`select * from conciliaciones`))).length === 0, 'cajero no ve conciliaciones');

  // Expedientes digitales
  const anaId = (await q(`select cliente_id from perfiles where id=$1`, [U.cliente]))[0].cliente_id;
  await as(U.cliente, () => q(`select registrar_documento($1,'certificado_ingresos','certificado.pdf',$2,1000,'application/pdf')`, [anaId, anaId + '/x-certificado.pdf']));
  await expectError(as(U.cliente, () => q(`select registrar_documento($1,'cedula','x.pdf')`, [pedro])), /No autorizado/, 'cliente no carga documentos a otro expediente');
  await expectError(as(U.asesor, () => q(`select registrar_documento($1,'cedula','x.pdf',$2)`, [pedro, anaId + '/x.pdf'])), /ruta del archivo/, 'la ruta debe estar en la carpeta del cliente');
  const docsCli = await as(U.cliente, () => q(`select distinct cliente_id from documentos_cliente`));
  ok(docsCli.length === 1 && docsCli[0].cliente_id === anaId, 'el cliente solo ve su expediente');
  const doc = (await q(`select id from documentos_cliente where estado='pendiente' limit 1`))[0].id;
  await as(U.asesor, () => q(`select revisar_documento($1,'verificado','ok')`, [doc]));
  await expectError(as(U.cajero, () => q(`select revisar_documento($1,'verificado')`, [doc])), /No autorizado/, 'cajero no revisa documentos');

  // Riesgo operacional
  ok((await q(`select count(*)::int n from riesgos_operacionales`))[0].n === 3, '3 eventos de riesgo operacional demo');
  await expectError(as(U.cliente, () => q(`select reportar_riesgo_operacional('fraude_externo','web','x',1,1)`)), /No autorizado/, 'cliente no reporta riesgos operacionales');
  const ro = await as(U.cajero, async () => (await q(`select reportar_riesgo_operacional('danos_activos','Oficina','Inundación',1,5,1000) id`))[0].id);
  await expectError(as(U.cajero, () => q(`select gestionar_riesgo_operacional($1,'mitigado')`, [ro])), /No autorizado/, 'cajero no gestiona riesgos operacionales');
  await as(U.riesgos, () => q(`select gestionar_riesgo_operacional($1,'mitigado','Póliza todo riesgo')`, [ro]));
  ok((await q(`select estado from riesgos_operacionales where id=$1`, [ro]))[0].estado === 'mitigado', 'oficial de riesgos mitiga el riesgo');
  ok((await as(U.cliente, () => q(`select * from riesgos_operacionales`))).length === 0, 'el cliente no ve riesgos operacionales');

  // Modelos predictivos: variables de la cartera
  const vr = await as(U.analista, () => q(`select * from v_cartera_riesgo`));
  ok(vr.length > 0 && vr.every(r => r.ingresos_mensuales !== null), 'v_cartera_riesgo para el modelo de PD (' + vr.length + ' créditos)');
  const vrc = await as(U.cliente, () => q(`select distinct titular from v_cartera_riesgo`));
  ok(vrc.length <= 1, 'el cliente solo ve el riesgo de sus créditos');
  const cuadre = await q(`select sum(debito)=sum(credito) c from asientos_contables`);
  ok(cuadre[0].c === true, 'partida doble se mantiene con los asientos de tesorería');
}

console.log(`\nResultado: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);

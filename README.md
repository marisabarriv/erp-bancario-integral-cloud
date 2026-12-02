# ERP Bancario Integral Cloud — Prototipo (parte 2)

Prototipo funcional del **ERP Bancario Integral Cloud** del taller final de *Diseño de Software I (IST 7121)*,
Universidad del Norte. Implementa en código la arquitectura **Clean de 4 capas** diseñada en la parte 1 con
Enterprise Architect: captación, colocación y gestión financiera sobre un **Core Banking transaccional** en el que
cada operación queda **registrada, validada, contabilizada y auditada**.

- **Aplicación desplegada:** https://erp-bancario-integral-cloud.vercel.app
- **Equipo:** Daniel Bohorquez, José Barreno y Maria Barros. **Profesor:** Wilson Nieto Bernal.
- **Documentación del proyecto:** carpeta [`docs/`](docs/00_LEEME_PRIMERO.md) (contexto, arquitectura, casos de uso, SQL y diagramas).

## Stack

| Pieza | Tecnología | Equivalente en la arquitectura objetivo |
|---|---|---|
| Canales (web y móvil) | Next.js 16 (App Router) + React 19 + Tailwind CSS 4, desplegado en **Vercel** | Web corporativa, portal empresarial, app móvil y de oficinas |
| Core Banking y RDBMS | **Supabase PostgreSQL**: funciones RPC PL/pgSQL en una transacción ACID | PostgreSQL / Aurora + microservicios |
| IAM | **Supabase Auth** (JWT) + roles en `perfiles` + **Row Level Security** | IAM, OAuth2 / JWT, Zero Trust |
| Event Streaming | Tabla `eventos` (patrón outbox) + **Supabase Realtime** | Kafka |
| BI | Vistas SQL de agregados + gráficas con Recharts | Data Lake / Warehouse y dashboards |
| Pruebas | Vitest (dominio y arquitectura) + PGlite (backend SQL) | — |

## Arquitectura Clean: carpetas ↔ capas

Numeración del equipo: **1 Entidades · 2 Adaptadores · 3 Casos de uso · 4 Infraestructura**.
Regla de dependencia: **Infraestructura → Adaptadores → Casos de uso → Entidades** (el código solo depende hacia el centro).

```
src/
├── domain/              CAPA 1 · ENTIDADES (TypeScript puro, sin imports de frameworks)
│   ├── entities/        Cliente, Cuenta, CDT, Crédito, Cuota, Transacción, Asiento, Alerta, Perfil…
│   └── rules/           calcularCuotaFrances, generarTablaAmortizacion, scoreCredito, validarMonto, encaje,
│                        brecha de liquidez, presupuesto, riesgo operacional, expediente, PD y pronósticos,
│                        esOperacionAML, calcularInteresCdt, verificarPartidaDoble, autorización por rol
├── application/         CAPA 3 · CASOS DE USO (solo importa domain)
│   ├── ports/           puertos de salida: ClienteRepository, CuentaRepository, CreditoRepository, SesionPort…
│   └── use-cases/       uc001GestionarClientes.ts … uc026ModelosPredictivos.ts (puertos de entrada)
├── adapters/            CAPA 2 · ADAPTADORES
│   ├── in/acciones/     controladores: Server Actions que invocan los casos de uso
│   ├── in/http/         controlador HTTP (exportación CSV)
│   ├── out/supabase/    repositorios que implementan los puertos con supabase.rpc(...) y consultas
│   └── presenters/      formato COP, fechas, etiquetas y CSV
├── modules/             UI por los 9 dominios: captacion, colocacion, clientes, operaciones, gestion, bi, gobierno
├── infrastructure/      CAPA 4 · INFRAESTRUCTURA: clientes Supabase (servidor y navegador), proxy de sesión,
│                        configuración y composition root (contenedor.ts)
├── app/                 rutas de Next.js (framework): (erp)/dashboard, clientes, cuentas, cdt, operaciones,
│                        creditos, cartera, contabilidad, tesoreria, presupuesto, conciliaciones, expedientes,
│                        riesgos, riesgo-operacional, bi, modelos, auditoria, eventos, informes,
│                        usuarios, canales, infraestructura, arquitectura · login
└── proxy.ts             protege las rutas (en Next.js 16 el antiguo "middleware" se llama proxy)
```

La regla de dependencia se verifica automáticamente de dos formas:
- `src/arquitectura.test.ts` revisa los imports de `domain` y `application` en cada `npm test`.
- `eslint.config.mjs` prohíbe que `domain` y `application` importen frameworks u otras capas.

La página **`/arquitectura`** de la app muestra las 4 capas con los colores TOGAF, este mapa, la tabla
arquitectura ↔ prototipo y los 15 diagramas de la parte 1.

## Casos de uso implementados

| UC | Pantalla | Rol(es) |
|---|---|---|
| UC-001 Registrar y administrar clientes (KYC) | `/clientes` | asesor, gerente, admin_ti |
| UC-002 / UC-003 Abrir cuenta de ahorro / corriente | `/cuentas`, `/clientes/[id]` | cliente, asesor, gerente |
| UC-004 Constituir CDT | `/cdt` | cliente, asesor, cajero, gerente |
| UC-005 Saldos y movimientos (paginados) | `/cuentas`, `/cuentas/[id]` | todos (el cliente solo ve lo suyo) |
| UC-006 Solicitar crédito (simulador de cuota francesa) | `/creditos` | cliente, asesor, gerente |
| UC-007 Evaluar crédito (score ≥ 600; > 200 M solo gerente) | `/creditos/[id]` | analista_credito, gerente |
| UC-008 / UC-009 Desembolsar y amortización | `/creditos/[id]` | cajero, gerente |
| UC-010 Depósitos, retiros, transferencias y pago de cuotas (flujo de 4 pasos) | `/operaciones`, `/creditos/[id]` | cliente, cajero, gerente |
| UC-011 Cartera y cobranza | `/cartera` | analista_credito, cajero, gerente |
| UC-012 Contabilidad (partida doble) | `/contabilidad` | director_financiero, auditor, gerente, admin_ti |
| UC-013 Alertas AML y fraude | `/riesgos` | oficial_riesgos, gerente (auditor y seguridad: lectura) |
| UC-014 Informes regulatorios (CSV) | `/informes` | director_financiero, auditor, gerente |
| UC-015 Identidades y accesos | `/login`, `/usuarios` | admin_ti, oficial_seguridad |
| UC-016 / UC-017 Infraestructura y respaldo (simulado + CSV) | `/infraestructura` | público; exportación: admin_ti |
| UC-018 Tablero BI | `/bi` | director_financiero, gerente, admin_ti, auditor |
| UC-019 Auditoría y eventos en vivo (Realtime) | `/auditoria`, `/eventos` | auditor y personal del banco |
| UC-020 Canales digitales | `/canales` | admin_ti |

### Subdominios del enunciado (UC-021 a UC-026, `docs/sql/08_subdominios.sql`)

| UC | Subdominio | Pantalla | Rol(es) |
|---|---|---|---|
| UC-021 Gestionar tesorería | 5 · **Tesorería**: encaje legal, índice de liquidez, brecha de liquidez por bandas, inversión y redención de excedentes (contabilizadas en partida doble) | `/tesoreria` | director_financiero, gerente (auditor: lectura) |
| UC-022 Gestionar presupuesto | 5 · **Presupuesto**: planeado vs. ejecutado por rubro, con el ejecutado tomado del libro mayor y semáforo de ejecución | `/presupuesto` | director_financiero, gerente (auditor: lectura) |
| UC-023 Conciliar operaciones | 6 · **Conciliaciones**: auxiliares (cuentas, CDT, cartera, inversiones) vs. libro mayor, tránsito y partida doble | `/conciliaciones` | director_financiero, gerente, auditor |
| UC-024 Gestionar expediente digital | 3 · **Expedientes digitales**: documentos KYC en un bucket privado de Supabase Storage, completitud por tipo de cliente y revisión | `/expedientes`, `/clientes/[id]` | cliente (el suyo), asesor, gerente, admin_ti; revisa: asesor, gerente, oficial_riesgos |
| UC-025 Gestionar riesgo operacional | 4 · **Riesgo operacional**: eventos por categoría de Basilea II, severidad probabilidad × impacto, mapa de calor y plan de mitigación | `/riesgo-operacional` | reporta: todo el personal; gestiona: oficial_riesgos, gerente |
| UC-026 Modelos predictivos | 8 · **Modelos predictivos**: PD con scoring logístico, pérdida esperada (PD × LGD × EAD), calificación por mora, pronóstico del recaudo y regresión de la actividad | `/modelos`, `/creditos/[id]` | director_financiero, gerente, admin_ti, auditor, analista_credito, oficial_riesgos |

Las reglas de estos subdominios son funciones puras de la Capa 1 (`src/domain/rules/tesoreria.ts`,
`riesgoOperacional.ts` y `predictivo.ts`) con pruebas en `subdominios.test.ts`. Las escrituras pasan por funciones
RPC que validan el rol, auditan y publican eventos (`InversionTesoreriaRealizada`, `PresupuestoDefinido`,
`ConciliacionEjecutada`, `DocumentoCargado`, `DocumentoRevisado`, `RiesgoOperacionalReportado`…).

## Usuarios de demostración

Se crean con `docs/sql/06_usuarios_demo.sql` (o a mano en Supabase → Authentication → Users, con «Auto Confirm User»).
Las contraseñas de prueba **no** están en el repositorio; se entregan aparte si el profesor las pide.

`cliente@demo.test` · `corporativo@demo.test` (cliente corporativo) · `asesor@demo.test` · `cajero@demo.test` · `analista@demo.test` · `gerente@demo.test` ·
`director@demo.test` · `riesgos@demo.test` · `seguridad@demo.test` · `auditor@demo.test` · `admin@demo.test`

## Cómo ejecutarlo en local

Requisitos: Node.js 20 o superior y un proyecto de Supabase.

1. En el SQL Editor de Supabase ejecuta, **en orden**: `docs/sql/01_esquema.sql`, `02_funciones.sql`,
   `03_seguridad_rls.sql`, `04_datos_demo.sql` y **`05_correcciones.sql`**.
2. Crea los 10 usuarios demo y asígnales su rol: ejecuta `docs/sql/06_usuarios_demo.sql` (reemplaza solo la contraseña
   de la línea 15), o créalos a mano y ejecuta las líneas `update perfiles …` comentadas al final de `04_datos_demo.sql`.
   Luego ejecuta `docs/sql/07_demo_ampliada.sql`: crea el cliente corporativo y carga créditos, CDT, cartera con una
   cuota vencida, transferencias y alertas, todo a través de las funciones del core. Por último ejecuta
   `docs/sql/08_subdominios.sql`: tesorería, presupuesto, conciliaciones, expedientes digitales (bucket privado
   `expedientes` de Storage), riesgo operacional y la vista de los modelos predictivos, con sus datos de demostración.
3. Copia `.env.example` a `.env.local` y pega la **Project URL** y la **anon / publishable key**
   (Project Settings → API). **Nunca** uses la `service_role` key.
4. Instala y arranca:

```bash
npm install
npm run dev          # http://localhost:3000
```

## Pruebas

```bash
npm test             # Vitest (47 pruebas): reglas de dominio (cuota francesa, score, AML, CDT, partida doble, encaje,
                     # presupuesto, riesgo operacional, expediente, PD y pronósticos) y regla de dependencia
npm run test:sql     # ejecuta los scripts SQL (01 a 05 y 08) en PostgreSQL embebido (PGlite) y prueba 80 escenarios por rol
npm run lint         # ESLint, incluida la regla de dependencia entre capas
npm run build        # compilación de producción
```

`npm run test:sql` simula Supabase (`auth.users`, `auth.uid()`, roles `anon` y `authenticated`) y recorre la demo
completa: KYC, apertura de cuentas, depósito, retiro sin saldo, alertas AML y de fraude, crédito de punta a punta,
CDT, transferencia, canal inactivo, partida doble, RLS por rol y acceso anónimo. Con `08_subdominios.sql` prueba además
el encaje (no se invierte por debajo de él), la redención, el presupuesto, que la conciliación cuadre después de todas
las operaciones, el expediente (el cliente solo carga y ve el suyo) y el riesgo operacional por rol.

## Correcciones al SQL (`docs/sql/05_correcciones.sql`)

Al probar los scripts se encontraron y corrigieron tres puntos (sin cambiar la lógica del resto):

1. **Seguridad:** `abrir_cuenta` y `solicitar_credito` permitían que un usuario recién registrado (rol cliente sin
   cliente vinculado) operara a nombre de otro cliente, porque `p_cliente <> mi_cliente_id()` da `NULL`. Se usa
   `IS DISTINCT FROM`.
2. **Transferencias a terceros:** el cliente no puede leer cuentas ajenas (RLS), así que no podía obtener el id de la
   cuenta destino. La nueva función `buscar_cuenta_destino(numero)` lo resuelve sin exponer saldos.
3. **UC-001 «editar clientes»:** se agrega `actualizar_cliente`.

## Despliegue

Guía paso a paso en [`docs/08_DESPLIEGUE_VERCEL_SUPABASE.md`](docs/08_DESPLIEGUE_VERCEL_SUPABASE.md). En Vercel se
configuran `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Production y Preview), y en Supabase →
Authentication → URL Configuration se pone la URL de Vercel. Se recomienda desactivar el registro público de usuarios
en Supabase (Authentication → Sign In / Providers) porque los usuarios los crea el administrador.

Rama de entrega: `prototipo-final`.

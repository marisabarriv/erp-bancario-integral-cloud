# 03 — Actores y casos de uso

## 1. Actores (tomados del enunciado) y su rol en el prototipo

| Actor | Responsabilidad (enunciado) | Rol en el prototipo (`perfiles.rol`) |
|---|---|---|
| Cliente personal | Apertura y administración de productos financieros, solicitudes y consultas | `cliente` (con cliente de tipo `persona`) |
| Cliente corporativo | Administración de productos empresariales y operaciones financieras | `cliente` (con cliente de tipo `empresa`) |
| Asesor comercial | Vinculación, actualización de clientes y comercialización de productos | `asesor` |
| Analista de crédito | Evaluación, análisis y aprobación de solicitudes según sus atribuciones | `analista_credito` |
| Cajero / Operador | Ejecución de operaciones autorizadas | `cajero` |
| Gerente de oficina | Supervisión y aprobación dentro de sus facultades | `gerente` |
| Director financiero | Control financiero, contable y presupuestal | `director_financiero` |
| Oficial de riesgos | Monitoreo de riesgos financieros y operacionales | `oficial_riesgos` |
| Oficial de seguridad | Gestión de ciberseguridad y controles de acceso | `oficial_seguridad` |
| Auditor interno | Consulta de trazabilidad, evidencias y controles | `auditor` (solo lectura) |
| Administrador de TI | Administración de infraestructura, aplicaciones y servicios | `admin_ti` |

Los actores extra del catálogo (Operaciones, Analista de cartera, Cumplimiento, Seguridad TI, Continuidad / TI,
Gobierno de datos, Administrador de canales) se cubren con los roles más cercanos, como indica la tabla de la sección 3.

## 2. Caso de uso principal — Gestionar integralmente las operaciones bancarias

- **Disparador:** solicitud de una operación o servicio financiero.
- **Prioridad:** crítica. **Frecuencia:** alta / transaccional. **Alcance:** 5 ciudades y todos los canales.

**Flujo básico** (diagrama 10 de la parte 1; es el corazón del prototipo):

1. **Registrar.** El usuario (cliente o cajero) solicita una operación: depósito, retiro, transferencia, pago de
   cuota, desembolso o apertura de CDT. Se crea la transacción en estado `registrada`, con su canal: oficina, web,
   móvil o corporativo.
2. **Validar.** Se aplican las reglas de negocio:
   - La cuenta existe y está activa.
   - El monto es mayor que 0.
   - El saldo alcanza (en retiros y transferencias).
   - **Reglas de fraude y AML:** si el monto es mayor o igual a 10.000.000 COP, o si hay más de 5 operaciones en 10
     minutos en la misma cuenta, se crea una alerta.
   - Si una regla de negocio falla, la transacción queda `rechazada`, con su motivo.
3. **Contabilizar.** Se actualiza el saldo y se generan los asientos contables por **partida doble** (débito y
   crédito). La transacción pasa a `contabilizada`.
4. **Auditar.** Se escribe el registro de auditoría (usuario, acción, entidad, detalle) y se publica el evento
   `TransaccionRegistrada`.

- **Resultado:** la operación financiera queda **registrada, validada, contabilizada y auditada**.
- **Flujo alterno:** si la validación falla, la operación queda rechazada y auditada, y no se mueve el saldo.

## 3. Catálogo UC-001 a UC-020 y su alcance en el prototipo

**Prioridad:**
- **MVP**: obligatorio, funciona de punta a punta con datos reales en Supabase.
- **Básico**: funcionalidad mínima, como una consulta, una exportación o una pantalla de configuración simple.
- **Simulado**: una página informativa que muestra cómo lo resuelve la arquitectura.

| ID | Caso de uso | Actor (enunciado) | Rol en la app | Dominio | Prioridad | Qué debe hacer el prototipo |
|---|---|---|---|---|---|---|
| UC-001 | Registrar y administrar clientes | Asesor comercial | asesor | 3 Clientes | **MVP** | Crear y editar clientes (persona o empresa), aprobar o rechazar el KYC y publicar el evento `ClienteVinculado` |
| UC-002 | Abrir cuenta de ahorro | Cliente / Asesor | asesor, cliente | 1 Captación | **MVP** | RPC `abrir_cuenta(tipo='ahorro')`, con número de cuenta generado y el evento `CuentaAbierta` |
| UC-003 | Abrir cuenta corriente | Cliente / Asesor | asesor, cliente | 1 Captación | **MVP** | Igual que UC-002, con `tipo='corriente'` |
| UC-004 | Constituir y administrar CDT | Cliente / Asesor | asesor, cliente | 1 Captación | **MVP** | RPC `constituir_cdt`: descuenta el monto de la cuenta, calcula el vencimiento y el interés, y publica el evento `CDTConstituido` |
| UC-005 | Consultar saldos y movimientos | Cliente | cliente (y personal) | 1 Captación | **MVP** | Lista de cuentas con saldo y movimientos paginados |
| UC-006 | Solicitar crédito | Cliente | cliente, asesor | 2 Colocación | **MVP** | Formulario con tipo (4 líneas), monto y plazo; el crédito queda `solicitado` |
| UC-007 | Evaluar y aprobar crédito | Analista / Comité | analista_credito, gerente | 4 Riesgos | **MVP** | Calcula un *score*, aprueba o rechaza y publica `CreditoAprobado`. Por encima de 200.000.000 COP aprueba el gerente (comité) |
| UC-008 | Desembolsar crédito | Operaciones | cajero, gerente | 2 Colocación | **MVP** | RPC `desembolsar_credito`: genera la tabla de amortización (sistema francés), abona en la cuenta y publica `CreditoDesembolsado` |
| UC-009 | Administrar cuotas y amortizaciones | Operaciones | cajero | 2 Colocación | **MVP** | Ver el plan de cuotas y el estado de cada una |
| UC-010 | Gestionar pagos y recaudos | Cliente / Cajero | cliente, cajero | 6 Operaciones | **MVP** | Depósitos, retiros, transferencias y pago de cuota con el flujo de 4 pasos; evento `PagoRecaudoRegistrado` |
| UC-011 | Gestionar cartera y cobranza | Analista de cartera | analista_credito | 2 Colocación | Básico | Lista de cuotas vencidas o pendientes por cliente |
| UC-012 | Gestionar contabilidad bancaria | Director financiero | director_financiero | 5 Gestión financiera | **MVP** | Libro de asientos y balance por cuenta contable (débitos = créditos) |
| UC-013 | Administrar riesgos financieros | Oficial de riesgos | oficial_riesgos | 4 Riesgos | **MVP** | Bandeja de alertas de fraude y AML: revisar y cerrar |
| UC-014 | Generar informes regulatorios | Cumplimiento | director_financiero, auditor | 9 Gobierno | Básico | Exportar a CSV las operaciones mayores o iguales a 10 M y el resumen de cartera |
| UC-015 | Gestionar identidades y accesos | Seguridad TI | oficial_seguridad, admin_ti | 9 Gobierno | **MVP** | Login con Supabase Auth, roles y asignación de rol a usuarios; RLS activo |
| UC-016 | Administrar infraestructura Cloud | Administrador TI | admin_ti | Capa 4 | Simulado | Página "Infraestructura": Vercel, Supabase y su equivalente con la arquitectura AWS |
| UC-017 | Gestionar respaldo y recuperación | Continuidad / TI | admin_ti | 9 Gobierno | Simulado | Explicar los backups diarios y PITR de Supabase; botón de "exportar datos" (CSV) |
| UC-018 | Gestionar Data Lake y BI | Gobierno de datos | director_financiero | 8 BI | **MVP** | Tablero con KPIs: captación total, cartera, operaciones por canal y por día, créditos por línea |
| UC-019 | Gestionar auditoría y trazabilidad | Auditor | auditor | 9 Gobierno | **MVP** | Consulta de la bitácora `auditoria` y del stream de `eventos`, con filtros |
| UC-020 | Administrar canales digitales | Administrador de canales | admin_ti | 7 Canales | Básico | Activar o desactivar canales (web, móvil, oficina, corporativo); un canal inactivo rechaza operaciones |

## 4. Flujos de los casos de uso clave

**UC-006 → UC-007 → UC-008 → UC-009 → UC-010 (crédito de punta a punta, para la demo):**
1. El cliente solicita un crédito de libre inversión por 10.000.000 a 24 meses. Queda `solicitado`.
2. El analista lo evalúa. Score = f(ingresos / cuota, antigüedad, saldo). Si el score ≥ 600 se aprueba; si no, se
   rechaza. Se publica `CreditoAprobado`.
3. El cajero lo desembolsa:
   - Se calcula la cuota con el sistema francés: `cuota = P·i / (1 − (1+i)^−n)`.
   - Se generan las 24 cuotas.
   - Se ejecuta el flujo de 4 pasos con una transacción `desembolso` sobre la cuenta del cliente.
   - Se crean los asientos y se publica `CreditoDesembolsado`.
4. El cliente paga la cuota 1. Se ejecuta el flujo de 4 pasos, la cuota queda `pagada` y se publica `PagoRecaudoRegistrado`.
5. El auditor ve todo en la bitácora y el director financiero ve los asientos cuadrados.

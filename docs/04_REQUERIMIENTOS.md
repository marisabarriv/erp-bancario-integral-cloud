# 04 — Requerimientos

## 1. Requerimientos funcionales

| ID | Requerimiento | UC | Criterio de aceptación |
|---|---|---|---|
| RF-01 | Autenticarse con correo y contraseña (Supabase Auth) y ver solo el menú de su rol | UC-015 | Un cajero no ve "Contabilidad"; un cliente solo ve sus propios productos |
| RF-02 | Asignar o cambiar el rol de un usuario | UC-015 | Solo `admin_ti` y `oficial_seguridad`; queda en la auditoría |
| RF-03 | Registrar cliente (persona o empresa) con documento único | UC-001 | Un documento duplicado da error claro |
| RF-04 | Aprobar o rechazar el KYC de un cliente | UC-001 | Sin KYC aprobado no se pueden abrir productos; publica `ClienteVinculado` |
| RF-05 | Abrir cuenta de ahorro o corriente con número único | UC-002/003 | Saldo inicial 0; evento `CuentaAbierta`; auditado |
| RF-06 | Constituir un CDT desde una cuenta, con monto, tasa EA y plazo | UC-004 | Descuenta el saldo, calcula vencimiento e interés; evento `CDTConstituido` |
| RF-07 | Consultar saldos y movimientos | UC-005 | El cliente solo ve sus cuentas (RLS) |
| RF-08 | Depósito, retiro y transferencia con el flujo registrar → validar → contabilizar → auditar | UC-010 | Se ven los 4 estados; un retiro sin saldo queda `rechazada` |
| RF-09 | Asientos de partida doble por cada operación contabilizada | UC-012 | En el balance, el total de débitos es igual al de créditos |
| RF-10 | Alertas de fraude y AML (monto ≥ 10 M o más de 5 operaciones en 10 min) | UC-013 | La alerta aparece en la bandeja del oficial de riesgos |
| RF-11 | Solicitar crédito en una de 4 líneas | UC-006 | Valida monto > 0 y plazo de 6 a 360 meses |
| RF-12 | Evaluar crédito con score y aprobar o rechazar; por encima de 200 M aprueba el gerente | UC-007 | Evento `CreditoAprobado`; auditado |
| RF-13 | Desembolsar con tabla de amortización (sistema francés) | UC-008/009 | La suma de los capitales de las cuotas es igual al monto; abono en la cuenta |
| RF-14 | Pagar una cuota desde una cuenta | UC-010 | La cuota queda `pagada`; se descuenta el saldo; evento `PagoRecaudoRegistrado` |
| RF-15 | Ver la cartera pendiente o vencida | UC-011 | Lista filtrable por estado |
| RF-16 | Tablero BI con KPIs y gráficas | UC-018 | Al menos 4 indicadores y 2 gráficas |
| RF-17 | Bitácora de auditoría y stream de eventos en vivo | UC-019 | Los eventos nuevos aparecen sin recargar (Realtime) |
| RF-18 | Exportar a CSV el informe regulatorio | UC-014 | El CSV contiene las operaciones ≥ 10 M |
| RF-19 | Activar o desactivar canales | UC-020 | Una operación por un canal inactivo se rechaza con su motivo |
| RF-20 | Páginas "Arquitectura" e "Infraestructura" | UC-016/017 | Muestran las 4 capas y la equivalencia con AWS, Vercel y Supabase |

## 2. Requerimientos no funcionales

| ID | Atributo | Requerimiento | Cómo se cumple en el prototipo |
|---|---|---|---|
| RNF-01 | Seguridad | Autenticación JWT y autorización por rol | Supabase Auth + tabla `perfiles` + **Row Level Security** en todas las tablas |
| RNF-02 | Integridad | Operaciones ACID; el saldo nunca queda negativo | Lógica en funciones PL/pgSQL `security definer`, dentro de una transacción; `CHECK (saldo >= 0)` |
| RNF-03 | Trazabilidad | Toda operación queda auditada | Cada RPC escribe en `auditoria`; las tablas no permiten INSERT directo desde el cliente |
| RNF-04 | Desacoplamiento | Integración por eventos | Tabla `eventos` (outbox) + Supabase Realtime |
| RNF-05 | Mantenibilidad | Clean Architecture | Carpetas `domain` / `application` / `adapters` / `infrastructure`; `domain` sin dependencias |
| RNF-06 | Disponibilidad / escalabilidad | Cloud Native | Vercel (edge, autoescalado) + Supabase administrado |
| RNF-07 | Usabilidad / omnicanal | Usable en web y móvil | Diseño responsivo; el canal se registra en cada operación |
| RNF-08 | Rendimiento | Las pantallas cargan rápido | Índices en las llaves foráneas y en `created_at`; paginación de 20 filas |
| RNF-09 | Privacidad | Mínimo privilegio | Un cliente solo ve sus datos; el auditor tiene solo lectura |
| RNF-10 | Calidad | Pruebas de las reglas de dominio | Pruebas unitarias de `calcularCuotaFrances`, `validarMonto` y `scoreCredito` |

## 3. Reglas de negocio (Capa 1 · dominio)

- **RN-01:** el saldo de una cuenta nunca es negativo.
- **RN-02:** no se abren productos a un cliente sin KYC `aprobado`.
- **RN-03:** cuota del sistema francés: `cuota = P·i / (1 − (1+i)^−n)`, con `i` = tasa mensual.
  Tasas mensuales sugeridas por línea:

  | Línea | Tasa mensual |
  |---|---|
  | Hipotecario | 1,0 % |
  | Vehicular | 1,4 % |
  | Educativo | 1,1 % |
  | Libre inversión | 1,9 % |
- **RN-04:** score de crédito de 0 a 1000. Se aprueba si es mayor o igual a 600. Los créditos por encima de
  200.000.000 requieren el rol `gerente`.
- **RN-05:** AML. Una operación ≥ 10.000.000 genera una alerta `aml`. Más de 5 operaciones en 10 minutos en la
  misma cuenta generan una alerta `fraude`. Las alertas **no bloquean** la operación, salvo el nivel `alto`.
- **RN-06:** un CDT tiene un plazo de 90, 180, 360 o 540 días. Interés = monto · ((1+EA)^(días/360) − 1).
- **RN-07:** cada operación contabilizada genera asientos que cuadran: suma de débitos = suma de créditos.
- **RN-08:** un canal inactivo rechaza las operaciones.

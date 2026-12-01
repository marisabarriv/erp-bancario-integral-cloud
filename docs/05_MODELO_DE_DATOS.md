# 05 — Modelo de datos y backend (Supabase)

El backend vive **en Supabase**: PostgreSQL, Auth y Realtime. Los scripts están en `sql/` y se ejecutan **en orden**:

| Archivo | Contenido |
|---|---|
| `01_esquema.sql` | Tipos enumerados, 13 tablas e índices |
| `02_funciones.sql` | Funciones RPC de los casos de uso, el flujo de 4 pasos, auditoría, eventos y vistas de BI |
| `03_seguridad_rls.sql` | Row Level Security por rol y la publicación de `eventos` en Realtime |
| `04_datos_demo.sql` | 5 sedes, 4 canales, clientes y cuentas de ejemplo, y el SQL para asignar roles a los usuarios demo |

## 1. Tablas por dominio

| Dominio | Tablas |
|---|---|
| 3 Clientes | `clientes` (persona o empresa, documento único, `kyc_estado`, ingresos) |
| 9 IAM | `perfiles` (1 a 1 con `auth.users`: rol, `cliente_id`, oficina) |
| 1 Captación | `cuentas` (ahorro o corriente, `saldo >= 0`), `cdts` |
| 2 Colocación | `creditos` (4 líneas, estado, score), `cuotas` (plan de amortización) |
| 6 Operaciones | `transacciones` (tipo, canal y estado: registrada → validada → contabilizada, o rechazada) |
| 5 Gestión financiera | `asientos_contables` (partida doble) |
| 4 Riesgos | `alertas_riesgo` (aml o fraude; nivel bajo, medio o alto) |
| 9 Integración | `eventos` (outbox = Event Streaming) |
| 9 Auditoría | `auditoria` (quién, rol, acción, entidad, detalle) |
| 7 Canales / organización | `canales` (activo sí o no), `oficinas` (5 sedes) |

```
clientes 1─* cuentas 1─* transacciones 1─* asientos_contables
clientes 1─* creditos 1─* cuotas          transacciones 1─* alertas_riesgo
clientes 1─* cdts                          perfiles *─1 clientes  (usuario rol cliente)
eventos, auditoria: escritos por todas las funciones
```

## 2. Funciones RPC (casos de uso) — se llaman con `supabase.rpc('nombre', {...})`

| Función | UC | Roles | Qué hace |
|---|---|---|---|
| `registrar_cliente(p_tipo, p_documento, p_nombre, p_email, p_telefono, p_ingresos)` | UC-001 | asesor, gerente, admin_ti | Crea el cliente y lo audita |
| `actualizar_kyc(p_cliente, p_estado)` | UC-001 | asesor, gerente | KYC aprobado o rechazado; si se aprueba, evento `ClienteVinculado` |
| `vincular_usuario_cliente(p_email, p_cliente)` | UC-001 | asesor, gerente, admin_ti | Asocia un usuario (login) con su cliente |
| `abrir_cuenta(p_cliente, p_tipo, p_oficina)` | UC-002/003 | asesor, gerente, cliente (propio) | Exige KYC aprobado; evento `CuentaAbierta` |
| `registrar_operacion(p_cuenta, p_tipo, p_monto, p_canal)` | UC-010 | personal, o cliente dueño | `deposito` o `retiro` con el flujo de 4 pasos |
| `transferir(p_origen, p_destino, p_monto, p_canal)` | UC-010 | personal, o cliente dueño del origen | Dos transacciones (salida y entrada) cuadradas |
| `constituir_cdt(p_cuenta, p_monto, p_tasa_ea, p_plazo_dias, p_canal)` | UC-004 | personal, o cliente dueño | Debita la cuenta y crea el CDT; evento `CDTConstituido` |
| `solicitar_credito(p_cliente, p_tipo, p_monto, p_plazo, p_cuenta_desembolso)` | UC-006 | cliente (propio), asesor, gerente | Crea el crédito `solicitado` con la cuota estimada |
| `score_credito(p_credito)` | UC-007 | autenticado | Score de 0 a 1000 (RN-04) |
| `evaluar_credito(p_credito, p_decision, p_observacion)` | UC-007 | analista_credito, gerente (> 200 M solo gerente) | Aprueba (score ≥ 600) o rechaza; evento `CreditoAprobado` |
| `desembolsar_credito(p_credito, p_canal)` | UC-008/009 | cajero, gerente | Abona en la cuenta, genera las cuotas con el sistema francés; evento `CreditoDesembolsado` |
| `pagar_cuota(p_cuota, p_cuenta, p_canal)` | UC-010 | personal, o cliente dueño | Debita la cuenta, separa capital e interés; evento `PagoRecaudoRegistrado` |
| `cerrar_alerta(p_alerta, p_nota)` | UC-013 | oficial_riesgos, gerente | Cierra la alerta |
| `asignar_rol(p_usuario, p_rol)` | UC-015 | admin_ti, oficial_seguridad | Cambia el rol de un usuario |
| `cambiar_canal(p_canal, p_activo)` | UC-020 | admin_ti | Activa o desactiva un canal |

Funciones internas (no expuestas):
- `_operacion`: implementa el flujo **REGISTRAR → VALIDAR → CONTABILIZAR → AUDITAR**.
- `_auditar` y `_publicar`: escriben la auditoría y los eventos.
- `_nuevo_usuario`: trigger que crea el perfil al registrarse un usuario.

**Reglas de AML y fraude implementadas en `_operacion`:**

| Condición | Nivel de alerta | Efecto |
|---|---|---|
| Monto ≥ 10.000.000 | `aml` medio | No bloquea la operación |
| Monto ≥ 100.000.000 | `aml` alto | La operación queda **retenida (rechazada)** para revisión |
| Más de 5 operaciones en 10 minutos | `fraude` medio | No bloquea la operación |

## 3. Vistas de BI (UC-018) y de informes (UC-014)

`v_kpis`, `v_operaciones_por_canal`, `v_operaciones_por_dia`, `v_creditos_por_linea`, `v_balance_contable`,
`v_informe_regulatorio`. Todas tienen `security_invoker`, así que respetan RLS: el personal ve el total del banco.

## 4. Plan de cuentas contables (simplificado)

| Cuenta | Naturaleza | Uso |
|---|---|---|
| 1105 Caja | Activo | Depósitos y retiros en efectivo |
| 1410 Cartera de créditos | Activo | Desembolsos (débito) y abonos a capital (crédito) |
| 2105 Depósitos de ahorro | Pasivo | Saldos de las cuentas de ahorro |
| 2110 Depósitos en cuenta corriente | Pasivo | Saldos de las cuentas corrientes |
| 2107 Certificados de depósito a término | Pasivo | CDT constituidos |
| 2199 Transferencias en tránsito | Puente | Transferencias entre cuentas |
| 4102 Ingresos por intereses | Ingreso | Intereses de las cuotas pagadas |

## 5. Seguridad (RLS)

- **Lectura según rol:**
  - El personal del banco ve los datos operativos.
  - El cliente solo ve sus clientes, cuentas, CDT, créditos, cuotas y transacciones.
  - Contabilidad: director_financiero, auditor, gerente y admin_ti.
  - Alertas: oficial_riesgos, auditor, gerente y oficial_seguridad.
  - Auditoría: auditor, admin_ti, oficial_seguridad, gerente y director_financiero.
- **Escritura:** no hay políticas INSERT, UPDATE ni DELETE, así que **solo se escribe por RPC**. Las funciones son
  `security definer` y verifican el rol, lo que garantiza que todo quede validado y auditado.
- **Desde el frontend usa solo la `anon key`.** La `service_role key` **nunca** va al navegador ni al repositorio.

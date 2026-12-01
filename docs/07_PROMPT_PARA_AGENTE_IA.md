# 07 — Prompt para el asistente de código (Claude Code u otro)

**Cómo usarlo:**
1. Clona tu repositorio vacío de GitHub.
2. Copia **este paquete completo** dentro, en una carpeta `docs/` (los `.md`, `sql/` y `entregables_parte1/Imagenes_diagramas/`).
3. Abre el asistente en la raíz del repositorio y pega el bloque de abajo.
4. Ve aprobando y probando por fases, como indica `06_PLAN_DE_DESARROLLO.md`.

---

```text
Eres un ingeniero de software senior. Vas a construir el PROTOTIPO de un "ERP Bancario Integral Cloud"
para un taller universitario (Diseño de Software, Universidad del Norte). La fecha límite es el
2 de diciembre de 2026 a las 20:00, así que prioriza un MVP funcional, desplegado y estable.

CONTEXTO OBLIGATORIO — lee primero estos archivos de la carpeta docs/:
- docs/01_CONTEXTO_DEL_PROYECTO.md  (enunciado, decisiones del equipo, colores)
- docs/02_ARQUITECTURA.md           (4 capas Clean, 9 dominios, traducción a Vercel + Supabase, estructura de carpetas)
- docs/03_CASOS_DE_USO.md           (actores, flujo principal, UC-001..UC-020 con prioridad MVP/Básico/Simulado)
- docs/04_REQUERIMIENTOS.md         (RF, RNF, reglas de negocio RN-01..RN-08)
- docs/05_MODELO_DE_DATOS.md        (tablas, RPC, RLS, vistas)
- docs/sql/*.sql                    (el backend YA está definido; NO cambies su lógica salvo para corregir errores)
- docs/06_PLAN_DE_DESARROLLO.md     (fases y checklist)

STACK:
- Next.js (App Router) + TypeScript + Tailwind CSS, desplegado en Vercel.
- Supabase (PostgreSQL + Auth + Realtime) con @supabase/ssr y @supabase/supabase-js.
- Gráficas con Recharts. Sin otros servicios de pago.
- Variables: NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (.env.local; nunca subas secretos ni la service_role key).

ARQUITECTURA (respétala; es la nota del curso):
- Clean Architecture con la numeración del equipo: 1 Entidades · 2 Adaptadores · 3 Casos de uso · 4 Infraestructura.
  Regla de dependencia: infraestructura → adaptadores → casos de uso → entidades.
- Estructura:
  src/domain/            (Capa 1) entidades y reglas puras: calcularCuotaFrances, scoreCredito, esOperacionAML, validarMonto.
                         CERO imports de Next, React o Supabase.
  src/application/       (Capa 3) ports/ (interfaces de repositorios y publicador) y use-cases/ (un archivo por UC, ej.
                         uc010GestionarPagos.ts) que dependen solo de domain y ports.
  src/adapters/          (Capa 2) in/ (server actions y route handlers = controladores), out/supabase/ (repositorios que
                         implementan los ports llamando supabase.rpc(...) o selects), presenters/ (formato de moneda,
                         fechas, estados).
  src/modules/<dominio>/ UI por dominio: captacion, colocacion, clientes, riesgos, gestion-financiera, operaciones,
                         canales, bi, gobierno.
  src/infrastructure/    (Capa 4) clientes de Supabase (server y browser), middleware de sesión y config.
  src/app/               rutas de Next.js.
- TODA escritura pasa por las funciones RPC de docs/sql/02_funciones.sql. Nunca hagas insert/update directos a las
  tablas desde el frontend (la RLS lo impide).

FUNCIONALIDAD (por rol; menú lateral según perfiles.rol):
1. /login con Supabase Auth (email y contraseña). Middleware que protege las rutas del ERP.
2. /dashboard según el rol: el cliente ve sus cuentas, créditos y CDT; el personal ve los KPIs de v_kpis.
3. /clientes (asesor): crear cliente (registrar_cliente), aprobar o rechazar KYC (actualizar_kyc), vincular usuario
   (vincular_usuario_cliente). UC-001.
4. /cuentas: abrir cuenta de ahorro o corriente (abrir_cuenta), ver saldos y movimientos paginados. UC-002, 003, 005.
5. /operaciones (cajero y cliente): depósito o retiro (registrar_operacion), transferencia (transferir). Tras cada
   operación muestra un "stepper" con los 4 pasos REGISTRAR → VALIDAR → CONTABILIZAR → AUDITAR y el resultado
   (o el motivo de rechazo). Selector de canal (oficina, web, movil, corporativo). UC-010.
6. /cdt: constituir CDT (constituir_cdt) con plazos de 90, 180, 360 o 540 días y el interés estimado. UC-004.
7. /creditos: el cliente o asesor solicita (solicitar_credito), con simulador de cuota francesa en vivo (regla de
   dominio); el analista o gerente evalúa (score_credito y evaluar_credito); el cajero desembolsa
   (desembolsar_credito); se ve la tabla de amortización; se paga una cuota (pagar_cuota); y la vista de cartera
   pendiente. UC-006 a UC-011.
8. /contabilidad (director_financiero): libro de asientos y v_balance_contable, con la verificación débitos = créditos. UC-012.
9. /riesgos (oficial_riesgos): bandeja de alertas_riesgo y cerrar_alerta. UC-013.
10. /bi: tarjetas con v_kpis y gráficas de v_operaciones_por_dia, v_operaciones_por_canal y v_creditos_por_linea. UC-018.
11. /auditoria (auditor): tabla auditoria con filtros, y /eventos con el stream EN VIVO mediante Supabase Realtime
    (suscripción a INSERT en la tabla eventos). UC-019.
12. /informes: descargar CSV de v_informe_regulatorio. UC-014.
13. /usuarios (admin_ti, oficial_seguridad): lista de perfiles y asignar_rol. UC-015.
14. /canales (admin_ti): activar o desactivar canales (cambiar_canal). UC-020.
15. /infraestructura: página estática con la tabla "Arquitectura AWS ↔ Prototipo Vercel/Supabase" de
    docs/02_ARQUITECTURA.md (sección 4), los backups de Supabase y la observabilidad. UC-016, UC-017.
16. /arquitectura: las 4 capas con los colores TOGAF, el mapeo de carpetas, la regla de dependencia y la imagen
    docs/entregables_parte1/Imagenes_diagramas/01*.png (cópiala a public/).

UI / UX:
- Español, diseño limpio y responsivo (web y móvil = omnicanal), formato de moneda COP.
- Paleta TOGAF de docs/01 (amarillo negocio, azul claro datos, celeste aplicación, verde tecnología) en insignias y en /arquitectura.
- Mensajes de error claros a partir de las excepciones de Postgres (ej. "Saldo insuficiente", "Score insuficiente").

CALIDAD:
- Pruebas unitarias (Vitest) de las reglas de src/domain.
- `npm run build` sin errores antes de cada commit. Commits pequeños por fase.
- README.md con: descripción, URL de producción, stack, cómo correr en local, mapa de carpetas Clean ↔ capas,
  y los usuarios demo (solo los correos, sin contraseñas).

FORMA DE TRABAJO:
- Sigue las fases de docs/06_PLAN_DE_DESARROLLO.md. Al terminar cada fase, resume lo hecho y cómo probarlo.
- Si algo del SQL no funciona, propón la corrección mínima en un archivo nuevo docs/sql/05_correcciones.sql.
- No inventes requisitos fuera de los documentos.
```

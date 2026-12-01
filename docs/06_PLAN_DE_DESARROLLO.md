# 06 — Plan de desarrollo

**Objetivo:** tener una app desplegada en Vercel, conectada a Supabase y con el repositorio en GitHub, **antes del 2
de diciembre de 2026 a las 20:00**.

**Estrategia:** primero el MVP de punta a punta (el flujo de 4 pasos y el crédito), luego los paneles, y los
extras solo si sobra tiempo. Haz **commits pequeños** y **despliega desde temprano** (la fase 1 ya termina en Vercel).

## Fases y tiempos

| Fase | Duración | Contenido | Resultado verificable |
|---|---|---|---|
| **0. Backend** | 30 min | Crear el proyecto Supabase, ejecutar `sql/01` a `04`, crear los 10 usuarios demo y asignar roles | En el SQL Editor, `select * from v_kpis;` devuelve datos |
| **1. Esqueleto y despliegue** | 1 h | Next.js (App Router, TypeScript, Tailwind), `@supabase/ssr`, carpetas Clean, login, layout con menú por rol, despliegue en Vercel | Se inicia sesión en la URL de Vercel y se ve el menú según el rol |
| **2. Capa 1 y Capa 3 (dominio y casos de uso)** | 1 h | Entidades TS, reglas puras (cuota francesa, score, AML), puertos y casos de uso que llaman a los repositorios | Las pruebas unitarias de las reglas pasan |
| **3. Captación y operaciones (MVP)** | 2 h | UC-001 a UC-005 y UC-010: clientes y KYC, abrir cuenta, depósito, retiro, transferencia, CDT, saldos y movimientos | Un depósito muestra los estados registrada → validada → contabilizada; un retiro sin saldo queda rechazado |
| **4. Colocación (MVP)** | 1,5 h | UC-006 a UC-009 y UC-011: solicitar, evaluar con score, desembolsar con amortización, pagar cuota y cartera | Demo de crédito completa (ver `03`, sección 4) |
| **5. Gestión, riesgos, BI y gobierno** | 1,5 h | UC-012 (asientos y balance), UC-013 (alertas), UC-018 (dashboard con gráficas), UC-019 (auditoría y eventos en vivo), UC-015 (usuarios y roles), UC-020 (canales), UC-014 (CSV) | El balance cuadra; los eventos aparecen en vivo |
| **6. Arquitectura y pulido** | 45 min | Páginas `/arquitectura` e `/infraestructura` (UC-016 y UC-017), README del repositorio, colores TOGAF, responsive | El profesor ve el puente entre diseño y prototipo |
| **7. Entrega** | 15 min | Rama `prototipo-final`, push, URL de producción, prueba con cada rol | Link y rama listos para enviar |

**Total estimado: unas 8,5 horas.** Si el tiempo se acaba, entrega lo que tengas desplegado tras la fase 4. Con
eso ya está el flujo principal y el crédito, que es lo que más pesa.

## Checklist

- [ ] Proyecto Supabase creado; SQL 01 a 04 ejecutados sin errores
- [ ] 10 usuarios demo creados y con rol asignado (ver `sql/04_datos_demo.sql`)
- [ ] Repositorio GitHub creado y proyecto Next.js en él
- [ ] Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en local y en Vercel
- [ ] Login y menú por rol
- [ ] Carpetas `src/domain`, `src/application`, `src/adapters`, `src/infrastructure`, con `domain` sin imports externos
- [ ] UC-001 clientes y KYC
- [ ] UC-002 y UC-003 abrir cuenta
- [ ] UC-004 CDT
- [ ] UC-005 saldos y movimientos
- [ ] UC-010 depósito, retiro, transferencia y pago de cuota (los 4 estados visibles)
- [ ] UC-006 a UC-009 crédito de punta a punta
- [ ] UC-011 cartera
- [ ] UC-012 contabilidad (balance cuadrado)
- [ ] UC-013 alertas AML y fraude
- [ ] UC-014 CSV regulatorio
- [ ] UC-015 usuarios y roles
- [ ] UC-016 y UC-017 páginas de infraestructura y respaldo
- [ ] UC-018 dashboard BI
- [ ] UC-019 auditoría y eventos en vivo
- [ ] UC-020 canales activos o inactivos
- [ ] Página `/arquitectura` con las 4 capas y la imagen de la parte 1
- [ ] README del repositorio con la URL, los usuarios demo (sin contraseñas reales) y la arquitectura
- [ ] Despliegue en producción probado con al menos 4 roles
- [ ] Rama de entrega publicada en GitHub

## Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| Error en el SQL al ejecutarlo | Ejecutar archivo por archivo y leer el mensaje. Los nombres de funciones y tablas están en `05`. Se puede pegar el error en el asistente de IA |
| La RLS no deja ver datos | Revisar que el usuario tenga el rol correcto en `perfiles` y, si es cliente, su `cliente_id` |
| Falta tiempo | Priorizar las fases 1, 3 y 4 y desplegar en cada fase |
| La build de Vercel falla | Correr `npm run build` en local antes de cada push y revisar las variables de entorno |

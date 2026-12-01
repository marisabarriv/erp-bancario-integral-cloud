# Paquete de traspaso — Prototipo ERP Bancario Integral Cloud

> **Empieza aquí.** Este paquete contiene todo lo necesario para construir y desplegar el prototipo
> (parte 2 del taller final) sin haber participado en las sesiones anteriores.

## Qué hay que entregar (parte 2 del taller)

- **Un prototipo funcional** del ERP Bancario Integral, hecho con herramientas de última generación.
- **Entregar:** el **link** de la aplicación desplegada (Vercel) **y la rama de GitHub**.
- **Fecha límite: 2 de diciembre de 2026 a las 20:00.**
- **Calificación:** 100 % si la solución está completa, 60 % si es parcial y 10 % si no hay solución.
- **Stack decidido por el equipo:** **Vercel** (hosting) y **Supabase** (PostgreSQL, Auth y Realtime). El frontend usa React con Next.js.

## Orden de lectura

| # | Archivo | Para qué sirve |
|---|---|---|
| 0 | `00_LEEME_PRIMERO.md` | Este archivo: el mapa del paquete |
| 1 | `01_CONTEXTO_DEL_PROYECTO.md` | El curso, el enunciado, qué se hizo en la parte 1, las decisiones y las reglas del equipo |
| 2 | `02_ARQUITECTURA.md` | Las 4 capas Clean, los 9 dominios, la infraestructura y cómo se traducen al código del prototipo |
| 3 | `03_CASOS_DE_USO.md` | Los actores, el caso de uso principal y UC-001 a UC-020, con su alcance en el prototipo |
| 4 | `04_REQUERIMIENTOS.md` | Requerimientos funcionales y no funcionales, con criterios de aceptación |
| 5 | `05_MODELO_DE_DATOS.md` | Las tablas, las funciones (RPC), la seguridad y los eventos; el SQL está en `sql/` |
| 6 | `06_PLAN_DE_DESARROLLO.md` | El plan por fases con tiempos y checklist, pensado para terminar a tiempo |
| 7 | `07_PROMPT_PARA_AGENTE_IA.md` | El prompt listo para pegar en un asistente de código (Claude Code u otro) |
| 8 | `08_DESPLIEGUE_VERCEL_SUPABASE.md` | La guía paso a paso para desplegar en Supabase, GitHub y Vercel |
| 9 | `09_DEMO_Y_ENTREGA.md` | El guion de demostración, la entrega y la preparación de la sustentación |

## Carpetas

```
Paquete_Prototipo_ERP_Bancario/
├── 00_LEEME_PRIMERO.md … 09_DEMO_Y_ENTREGA.md
├── sql/
│   ├── 01_esquema.sql        # tablas, tipos, índices
│   ├── 02_funciones.sql      # casos de uso transaccionales (RPC) + eventos + auditoría
│   ├── 03_seguridad_rls.sql  # roles y Row Level Security
│   └── 04_datos_demo.sql     # oficinas y datos de ejemplo
└── entregables_parte1/
    ├── Especificaciones del Parcial 2026-30.pdf    # enunciado original
    ├── Informe_ERP_Bancario_Integral_Cloud.pdf     # informe de arquitectura (parte 1)
    ├── ERP_Bancario_Integral_Cloud_Final.eapx      # modelo de Enterprise Architect
    └── Imagenes_diagramas/                         # los 15 diagramas en PNG
```

## Ruta rápida (si tienes poco tiempo)

1. Lee los archivos `01`, `02` (sección 5) y `03`.
2. Crea el proyecto en Supabase y ejecuta los 4 SQL en orden (`08`, pasos 1 a 3).
3. Pega el prompt de `07` en tu asistente de código, en una carpeta vacía con el repositorio clonado.
4. Sigue el checklist de `06` y despliega con `08`.
5. Ensaya la demo con `09`.

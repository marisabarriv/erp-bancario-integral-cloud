# 01 — Contexto del proyecto

## 1. Curso y equipo

- **Curso:** Diseño de Software I (IST 7121), Universidad del Norte. **Profesor:** Wilson Nieto Bernal.
- **Integrantes:** Daniel Bohorquez, José Barreno y Maria Barros.
- **Trabajo:** Taller final, *"Diseño e implementación de un ERP Bancario Integral basado en Cloud Computing"*.
  El enunciado completo está en `entregables_parte1/Especificaciones del Parcial 2026-30.pdf`.

El taller tiene dos partes:

| Parte | Qué pide | Estado |
|---|---|---|
| 1 | Diseñar la arquitectura TI bajo **Clean Architecture** y entregar un PDF con diagramas de **Enterprise Architect** únicamente | **Hecha** (ver `entregables_parte1/`) |
| 2 | Construir un **prototipo** con herramientas de última generación y entregar el **link y la rama de GitHub** antes del **2 de diciembre de 2026 a las 20:00** | **Pendiente: es lo que construye este paquete** |

## 2. El problema (resumen del enunciado)

Hay que diseñar, desarrollar y poner en operación un **ERP bancario integral sobre Cloud** que centralice y
automatice los procesos de **captación**, **colocación** y **gestión administrativa y financiera** del banco.
Debe tener un **Core Banking transaccional** como núcleo de captación y colocación.

**Dimensión del banco:**

| Dato | Valor |
|---|---|
| Clientes personales | 250.000 |
| Clientes corporativos | 10.000 |
| Ciudades de operación | 5 |
| Colaboradores | 500 |
| Captación | Cuentas de ahorro, cuentas corrientes y CDT |
| Colocación | Créditos hipotecarios, vehiculares, educativos y de libre inversión |
| Clientes | Personas naturales y empresas |
| Canales | Oficinas, portal web, aplicaciones móviles y canales corporativos |

**Caso de uso principal: "Gestionar integralmente las operaciones bancarias".**

| Elemento | Especificación |
|---|---|
| Sistema | ERP Bancario Integral Cloud |
| Actor principal | Cliente / Usuario bancario |
| Actores secundarios | Cajero, asesor, gerente, analista de crédito, administrador, auditor |
| Disparador | Solicitud de una operación o servicio financiero |
| Prioridad | Crítica |
| Frecuencia | Alta / transaccional |
| Alcance | Cinco ciudades y todos los canales bancarios |
| **Resultado** | **Operación financiera registrada, validada, contabilizada y auditada** |

El caso de uso principal se descompone en **9 dominios funcionales independientes**, integrados mediante
**servicios y eventos transaccionales**:

1. Captación
2. Colocación
3. Clientes (CRM)
4. Riesgos
5. Gestión financiera
6. Operaciones
7. Canales digitales
8. BI y analítica
9. Gobierno, seguridad, auditoría e integración transversal

El detalle de los dominios está en `02_ARQUITECTURA.md`, y los casos de uso UC-001 a UC-020 en `03_CASOS_DE_USO.md`.

**Arquitectura tecnológica objetivo:** Cloud First / Cloud Native. Todos los servicios están en la nube, sin
centros de datos locales para el procesamiento central.

## 3. Lo que se hizo en la parte 1 (arquitectura)

En Enterprise Architect se construyó un modelo de **15 diagramas** en notación **ArchiMate 3** (más UML para los
casos de uso), organizado en **4 capas de Clean Architecture**. Está disponible en `entregables_parte1/`:

- `ERP_Bancario_Integral_Cloud_Final.eapx`: el modelo editable (se abre con Enterprise Architect).
- `Informe_ERP_Bancario_Integral_Cloud.pdf`: un informe de 22 páginas con texto, tablas y las 15 figuras.
- `Imagenes_diagramas/`: los 15 diagramas en PNG.

| # | Diagrama |
|---|---|
| 01 | Vista integrada de las 4 capas |
| 02 | Regla de dependencia entre capas |
| 03 | Capa 1 – Entidades del dominio bancario |
| 04 | Capa 2 – Adaptadores de entrada y salida, puertos y sistemas externos |
| 05 | Capa 2 – Adaptadores sobre las entidades |
| 06 | Capa 2 – Arquitectura funcional (9 dominios) |
| 07 | Capa 2 – Integración por eventos transaccionales |
| 08 | Capa 3 – Caso de uso principal |
| 09 | Capa 3 – Catálogo UC-001 a UC-020 |
| 10 | Capa 3 – Flujo: registrar → validar → contabilizar → auditar |
| 11 | Capa 3 – Trazabilidad de casos de uso a dominios |
| 12 | Capa 4 – Componentes de infraestructura de la especificación |
| 13 | Capa 4 – Despliegue Cloud en AWS (VPC, 2 zonas de disponibilidad, subredes) |
| 14 | Entregables y su trazabilidad con las capas |
| 15 | Roadmap de 18 meses |

## 4. Decisiones del equipo (respétalas)

1. **Numeración de capas (decisión del equipo):**
   **1 Entidades · 2 Adaptadores · 3 Casos de uso · 4 Infraestructura.**
   La diapositiva 26 del curso ordena Clean como Entidades → Casos de uso → Adaptadores → Frameworks. El equipo
   eligió su propia numeración, y la dependencia sigue la regla de Clean:
   *Infraestructura → Adaptadores → Casos de uso → Entidades.*
2. **Colores (convención TOGAF / ArchiMate por capa):**

   | Color | Capa TOGAF | Capa del modelo |
   |---|---|---|
   | Amarillo `#FFFFB5` | Negocio | Capa 3 – Casos de uso |
   | Azul claro `#DAE8FC` | Datos | Capa 1 – Entidades |
   | Celeste `#B5FFFF` | Aplicación | Capa 2 – Adaptadores |
   | Verde `#C9E7B7` | Tecnología | Capa 4 – Infraestructura |
   | Rosado `#FFE0E0` | Implementación | Roadmap y entregables |
   | Gris claro `#F3F3F3` | Externos | Sistemas externos |

   **Sugerencia:** usa la misma paleta en la interfaz del prototipo (por ejemplo, en insignias o en la página
   "Arquitectura") para que la parte 1 y la parte 2 se vean conectadas.
3. **Regla de fuentes de la parte 1:** la arquitectura solo usa conceptos y tecnologías que están en las
   **diapositivas del curso** o en el **enunciado**.
   Para el prototipo, el equipo eligió **Vercel + Supabase**. En la sustentación, relaciónalos con la arquitectura así:
   - Supabase PostgreSQL = el RDBMS PostgreSQL de la arquitectura.
   - Supabase Auth = IAM con OAuth2 / JWT.
   - Vercel = la nube que despliega los canales y servicios.
4. **Los casos de uso en UML:** ArchiMate no tiene elemento de caso de uso, y el curso usa UML para las vistas técnicas.

## 5. Conceptos del curso que conviene dominar para la sustentación

- **Clean Architecture** (diap. 26): capas concéntricas. Las reglas de negocio quedan al centro y los frameworks
  afuera. **Regla de dependencia:** el código solo depende hacia el centro.
- **Hexagonal / puertos y adaptadores** (diap. 24): el ejemplo del curso es justo bancario. El dominio calcula la
  elegibilidad de un préstamo, el puerto de entrada es "enviar solicitud de préstamo" y el adaptador de entrada es
  una API REST o una interfaz web. El puerto de salida es "consultar cliente" y el adaptador de salida es un
  repositorio SQL o una API bancaria externa.
- **Arquitectura dirigida por eventos:** los dominios publican eventos y otros dominios reaccionan de forma desacoplada.
- **TOGAF / ArchiMate** para la arquitectura empresarial y **UML** para las vistas técnicas (deck de Estilos, diap. 33).

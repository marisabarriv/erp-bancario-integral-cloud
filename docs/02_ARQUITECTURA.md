# 02 — Arquitectura

## 1. Las 4 capas (numeración del equipo)

```
        ┌───────────────────────────────────────────────────────────────┐
        │ Capa 4 · INFRAESTRUCTURA  (Tecnología · verde)                │
        │   ┌───────────────────────────────────────────────────────┐   │
        │   │ Capa 3 · CASOS DE USO  (Negocio · amarillo)           │   │
        │   │   ┌───────────────────────────────────────────────┐   │   │
        │   │   │ Capa 2 · ADAPTADORES  (Aplicación · celeste)  │   │   │
        │   │   │   ┌───────────────────────────────────────┐   │   │   │
        │   │   │   │ Capa 1 · ENTIDADES  (Datos · azul)    │   │   │   │
        │   │   │   └───────────────────────────────────────┘   │   │   │
        │   │   └───────────────────────────────────────────────┘   │   │
        │   └───────────────────────────────────────────────────────┘   │
        └───────────────────────────────────────────────────────────────┘
  Dependencias:  Infraestructura ──sirve a──▶ Adaptadores ──realiza──▶ Casos de uso ──usa──▶ Entidades
```

| Capa | Contenido |
|---|---|
| **1. Entidades** | Cliente (persona natural / empresa), expediente digital (KYC), producto financiero, producto de captación (cuenta de ahorros, cuenta corriente, CDT), saldo e intereses, crédito (hipotecario, vehicular, educativo, libre inversión), cuota / plan de amortización, transacción, pago / recaudo, conciliación, asiento contable, posición de tesorería, presupuesto, evaluación de riesgo, alerta de fraude y AML, canal, oficina (5 ciudades), colaborador (500), registro de auditoría |
| **2. Adaptadores** | Los 9 dominios funcionales como microservicios (sección 2); el Core Banking transaccional (Captación + Colocación); adaptadores de **entrada** (controladores REST, presentadores, consumidores de eventos); adaptadores de **salida** (repositorios SQL / NoSQL, publicador de eventos, gateways a externos); el **puerto de entrada** (interfaces de casos de uso) y el **puerto de salida** (interfaces de repositorio y gateway); los sistemas externos (pasarela de pagos PSE-PayU, entes de control, notificaciones) |
| **3. Casos de uso** | El caso de uso principal, UC-001 a UC-020 y el flujo **registrar → validar → contabilizar → auditar** |
| **4. Infraestructura** | Los 12 componentes de la especificación (sección 3) y el despliegue Cloud |

## 2. Los 9 dominios funcionales (Capa 2)

| # | Dominio | Componentes | Entidades que gestiona |
|---|---|---|---|
| 1 | **Captación** *(Core Banking)* | Cuentas de ahorro, Cuentas corrientes, CDT, Intereses y saldos | Cuenta, CDT, Saldo |
| 2 | **Colocación** *(Core Banking)* | Créditos hipotecarios, vehiculares, educativos, Libre inversión | Crédito, Cuota |
| 3 | **Clientes (CRM)** | Personas y empresas, KYC / vinculación, Expedientes digitales | Cliente, Expediente |
| 4 | **Riesgos** | Riesgo crediticio, Riesgo operacional, Fraude y AML | Evaluación de riesgo, Alerta |
| 5 | **Gestión financiera** | Contabilidad, Tesorería, Presupuesto | Asiento, Posición de tesorería, Presupuesto |
| 6 | **Operaciones** | Transacciones, Conciliaciones, Pagos y recaudos | Transacción, Pago, Conciliación |
| 7 | **Canales digitales** | Web corporativa, App móvil, Portal empresarial, Aplicación de oficinas | Canal |
| 8 | **BI y analítica** | Data Lake / Warehouse, Dashboards, Modelos predictivos | — (consume eventos) |
| 9 | **Gobierno, seguridad, auditoría e integración** | API Gateway / API Management, Event Streaming, Gobierno de datos, Seguridad (identidades y accesos), Auditoría y trazabilidad | Registro de auditoría |

**Eventos transaccionales:**

| Evento | Productor | Consumidores |
|---|---|---|
| `ClienteVinculado` | KYC / vinculación | Fraude y AML, Data Lake |
| `CuentaAbierta` | Cuentas de ahorro / corrientes | Contabilidad, Auditoría |
| `CDTConstituido` | CDT | Contabilidad, Tesorería |
| `CreditoAprobado` | Colocación | Tesorería, Auditoría |
| `CreditoDesembolsado` | Transacciones | Contabilidad, Tesorería |
| `TransaccionRegistrada` | Transacciones | Fraude y AML, Conciliaciones, Auditoría, Data Lake |
| `PagoRecaudoRegistrado` | Pagos y recaudos | Contabilidad, Conciliaciones |

## 3. Infraestructura (Capa 4)

**Componentes esperados según el enunciado** (todos están modelados en la parte 1):

| Sección | Componentes | Característica |
|---|---|---|
| Cloud Network | VPC / VNet, subredes, VPN, conectividad privada | Segmentación por ambientes y dominios |
| Seguridad perimetral | WAF, Firewall, DDoS Protection | Protección de aplicaciones y redes |
| Balanceo | Load Balancer, API Gateway | Distribución de carga |
| Aplicaciones | Microservicios, contenedores, Kubernetes | Escalabilidad horizontal |
| Servidores | Máquinas virtuales y servicios administrados | Alta disponibilidad |
| Bases de datos | RDBMS, NoSQL, caché | Replicación y cifrado |
| Integración | API Management, Event Streaming | Interoperabilidad |
| Data Lake | Object Storage, Data Lakehouse | Información estructurada y no estructurada |
| BI | Data Warehouse, dashboards | Analítica y decisiones |
| Canales | Apps móviles, web, portales | Acceso omnicanal |
| Observabilidad | Logs, métricas, trazas, SIEM | Monitoreo continuo |
| Respaldo | Backup, snapshots, replicación | Recuperación ante incidentes |

**Despliegue de referencia (parte 1, AWS):**
- El tráfico de Internet pasa por DDoS Protection, WAF, Internet Gateway, Firewall y Load Balancer hasta el API Gateway (Kong).
- Las oficinas entran por VPN y conectividad privada.
- La VPC se divide en **2 zonas de disponibilidad**, cada una con estas subredes:
  - Pública: el Load Balancer.
  - Privada de aplicaciones: el clúster Kubernetes sobre EC2, con los microservicios en contenedores.
  - Privada de datos: RDBMS PostgreSQL / Aurora (primaria y réplica), Kafka, NoSQL y Redis.
- Servicios administrados: Object Storage, Databricks, Redshift, Dashboards, SIEM, Backup, API Management y Servicios administrados.

## 4. Cómo se traduce la arquitectura al prototipo (Vercel + Supabase)

El prototipo es una **versión reducida y funcional** de la arquitectura. Cada pieza de la arquitectura tiene un
equivalente concreto. Muestra esta tabla en la sustentación.

| Arquitectura (parte 1) | Prototipo (parte 2) |
|---|---|
| Cloud First / Cloud Native | Todo en la nube: Vercel y Supabase, sin servidores locales |
| Canales: web corporativa, portal empresarial, app de oficinas, app móvil | Una aplicación web **React / Next.js** responsiva, con vistas por rol (cliente, asesor, cajero…) |
| API Gateway / API Management | Rutas del servidor de Next.js (Route Handlers / Server Actions) más la API REST de Supabase |
| Microservicios por dominio (Capa 2) | Módulos separados por dominio en el código (`src/modules/<dominio>`) y funciones SQL por dominio |
| Core Banking transaccional | Funciones transaccionales de PostgreSQL (RPC) que **registran, validan, contabilizan y auditan** en una sola transacción ACID |
| RDBMS PostgreSQL / Aurora | **Supabase PostgreSQL** |
| IAM, OAuth2 / JWT, Zero Trust | **Supabase Auth** (JWT), los roles en la tabla `perfiles` y **Row Level Security** en cada tabla |
| Event Streaming (Kafka) | Una tabla **`eventos`** (patrón outbox) más **Supabase Realtime** para mostrar los eventos en vivo |
| Auditoría y trazabilidad | Una tabla **`auditoria`**: cada RPC escribe quién hizo qué y cuándo |
| Fraude y AML | Reglas en la función de validación, que generan **alertas** en `alertas_riesgo` |
| Data Lake / Warehouse, Dashboards (BI) | Vistas SQL de agregados más un tablero con gráficas en la app |
| Load Balancer, escalabilidad, alta disponibilidad | Red edge y escalado automático de Vercel; la infraestructura administrada de Supabase |
| Backup, snapshots | Backups automáticos de Supabase (se explican en la página "Infraestructura") |
| Observabilidad | Logs de Vercel y de Supabase (se explican en la página "Infraestructura") |

## 5. Estructura de código Clean del prototipo

La regla de dependencia se aplica en las carpetas: `domain` no importa nada externo, `application` solo
importa `domain`, `adapters` implementa los puertos y `infrastructure` contiene frameworks y clientes.

```
src/
├── domain/                     # CAPA 1 · ENTIDADES (TypeScript puro, sin imports de frameworks)
│   ├── entities/               # Cliente, Cuenta, CDT, Credito, Cuota, Transaccion, AsientoContable…
│   └── rules/                  # reglas puras: calcularCuotaFrances(), validarMonto(), scoreCredito(), esOperacionAML()
├── application/                # CAPA 3 · CASOS DE USO (solo importa domain y ports)
│   ├── ports/                  # puertos de SALIDA: interfaces ClienteRepository, CuentaRepository, EventPublisher…
│   └── use-cases/              # uc001RegistrarCliente.ts … uc020AdministrarCanales.ts (puertos de ENTRADA)
├── adapters/                   # CAPA 2 · ADAPTADORES
│   ├── in/                     # controladores: server actions y route handlers que invocan casos de uso
│   ├── out/supabase/           # repositorios que implementan los puertos con Supabase (RPC / queries)
│   └── presenters/             # transforman entidades a DTO / view-models para la UI
├── modules/                    # agrupación por los 9 DOMINIOS (UI + acciones de cada dominio)
│   ├── captacion/ colocacion/ clientes/ riesgos/ gestion-financiera/
│   └── operaciones/ canales/ bi/ gobierno/
├── infrastructure/             # CAPA 4 · INFRAESTRUCTURA
│   ├── supabase/               # createServerClient / createBrowserClient (@supabase/ssr)
│   └── config/                 # variables de entorno
└── app/                        # Next.js App Router (framework / driver de entrada)
    ├── (auth)/login
    └── (erp)/dashboard, clientes, cuentas, cdt, creditos, operaciones,
              contabilidad, riesgos, auditoria, eventos, bi, usuarios, infraestructura, arquitectura
```

> **Importante para la nota:** incluye en la app una página **`/arquitectura`** que muestre las 4 capas, la
> tabla de la sección 4 y la imagen `01 - Arquitectura Clean…png` de la parte 1. Así el profesor ve la conexión
> entre el diseño y el prototipo.

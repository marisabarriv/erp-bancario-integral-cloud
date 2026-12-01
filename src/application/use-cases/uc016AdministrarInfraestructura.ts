// UC-016 · Administrar infraestructura Cloud (Capa 4). Alcance en el prototipo: SIMULADO.
// Expone el catálogo de la especificación y su equivalente en el prototipo (Vercel + Supabase).

export interface ComponenteInfraestructura {
  seccion: string;
  componentes: string;
  caracteristica: string;
  arquitecturaAws: string;
  prototipo: string;
}

/** Los 12 componentes del enunciado (docs/02, sección 3) y cómo se resuelven en el prototipo. */
export const COMPONENTES_INFRAESTRUCTURA: ComponenteInfraestructura[] = [
  { seccion: "Cloud Network", componentes: "VPC / VNet, subredes, VPN, conectividad privada", caracteristica: "Segmentación por ambientes y dominios", arquitecturaAws: "VPC con 2 zonas de disponibilidad y subredes pública, de aplicaciones y de datos; VPN para oficinas", prototipo: "Red administrada de Vercel y Supabase; ambientes Production y Preview" },
  { seccion: "Seguridad perimetral", componentes: "WAF, Firewall, DDoS Protection", caracteristica: "Protección de aplicaciones y redes", arquitecturaAws: "DDoS Protection, WAF, Internet Gateway y Firewall", prototipo: "Protección DDoS y firewall de la red edge de Vercel; HTTPS obligatorio" },
  { seccion: "Balanceo", componentes: "Load Balancer, API Gateway", caracteristica: "Distribución de carga", arquitecturaAws: "Load Balancer en la subred pública y API Gateway (Kong)", prototipo: "Red edge de Vercel + rutas del servidor de Next.js + API REST de Supabase (PostgREST)" },
  { seccion: "Aplicaciones", componentes: "Microservicios, contenedores, Kubernetes", caracteristica: "Escalabilidad horizontal", arquitecturaAws: "Clúster Kubernetes sobre EC2 con los microservicios de los 9 dominios", prototipo: "Funciones serverless de Vercel con autoescalado; módulos por dominio en src/modules" },
  { seccion: "Servidores", componentes: "Máquinas virtuales y servicios administrados", caracteristica: "Alta disponibilidad", arquitecturaAws: "EC2 en 2 zonas de disponibilidad", prototipo: "Servicios administrados (Vercel y Supabase), sin servidores propios" },
  { seccion: "Bases de datos", componentes: "RDBMS, NoSQL, caché", caracteristica: "Replicación y cifrado", arquitecturaAws: "PostgreSQL / Aurora (primaria y réplica), NoSQL y Redis", prototipo: "Supabase PostgreSQL con cifrado en reposo y en tránsito, RLS y funciones ACID" },
  { seccion: "Integración", componentes: "API Management, Event Streaming", caracteristica: "Interoperabilidad", arquitecturaAws: "API Management y Kafka", prototipo: "Tabla eventos (patrón outbox) + Supabase Realtime" },
  { seccion: "Data Lake", componentes: "Object Storage, Data Lakehouse", caracteristica: "Información estructurada y no estructurada", arquitecturaAws: "Object Storage y Databricks", prototipo: "Vistas SQL de agregados; exportación CSV" },
  { seccion: "BI", componentes: "Data Warehouse, dashboards", caracteristica: "Analítica y decisiones", arquitecturaAws: "Redshift y Dashboards", prototipo: "Vistas v_kpis, v_operaciones_* y tablero con gráficas (Recharts)" },
  { seccion: "Canales", componentes: "Apps móviles, web, portales", caracteristica: "Acceso omnicanal", arquitecturaAws: "Web corporativa, portal empresarial, app de oficinas y app móvil", prototipo: "Una app web responsiva con vistas por rol; el canal se registra en cada operación" },
  { seccion: "Observabilidad", componentes: "Logs, métricas, trazas, SIEM", caracteristica: "Monitoreo continuo", arquitecturaAws: "SIEM, logs y métricas centralizados", prototipo: "Logs de Vercel (funciones) y de Supabase (API, Auth, Postgres); bitácora de auditoría" },
  { seccion: "Respaldo", componentes: "Backup, snapshots, replicación", caracteristica: "Recuperación ante incidentes", arquitecturaAws: "AWS Backup y réplica de la base de datos", prototipo: "Backups administrados de Supabase y PITR opcional; exportación CSV (UC-017)" },
];

/** Tabla "Arquitectura (parte 1) ↔ Prototipo (parte 2)" de docs/02, sección 4. */
export const EQUIVALENCIAS_ARQUITECTURA: { arquitectura: string; prototipo: string }[] = [
  { arquitectura: "Cloud First / Cloud Native", prototipo: "Todo en la nube: Vercel y Supabase, sin servidores locales" },
  { arquitectura: "Canales: web corporativa, portal empresarial, app de oficinas, app móvil", prototipo: "Una aplicación web React / Next.js responsiva, con vistas por rol" },
  { arquitectura: "API Gateway / API Management", prototipo: "Rutas del servidor de Next.js (Route Handlers / Server Actions) más la API REST de Supabase" },
  { arquitectura: "Microservicios por dominio (Capa 2)", prototipo: "Módulos por dominio (src/modules/<dominio>) y funciones SQL por dominio" },
  { arquitectura: "Core Banking transaccional", prototipo: "Funciones PostgreSQL (RPC) que registran, validan, contabilizan y auditan en una transacción ACID" },
  { arquitectura: "RDBMS PostgreSQL / Aurora", prototipo: "Supabase PostgreSQL" },
  { arquitectura: "IAM, OAuth2 / JWT, Zero Trust", prototipo: "Supabase Auth (JWT), roles en perfiles y Row Level Security en cada tabla" },
  { arquitectura: "Event Streaming (Kafka)", prototipo: "Tabla eventos (patrón outbox) + Supabase Realtime en vivo" },
  { arquitectura: "Auditoría y trazabilidad", prototipo: "Tabla auditoria: cada RPC escribe quién hizo qué y cuándo" },
  { arquitectura: "Fraude y AML", prototipo: "Reglas en la validación que generan alertas en alertas_riesgo" },
  { arquitectura: "Data Lake / Warehouse, Dashboards (BI)", prototipo: "Vistas SQL de agregados y tablero con gráficas" },
  { arquitectura: "Load Balancer, escalabilidad, alta disponibilidad", prototipo: "Red edge y autoescalado de Vercel; infraestructura administrada de Supabase" },
  { arquitectura: "Backup, snapshots", prototipo: "Backups automáticos de Supabase" },
  { arquitectura: "Observabilidad", prototipo: "Logs de Vercel y de Supabase" },
];

export class Uc016AdministrarInfraestructura {
  catalogo() {
    return { componentes: COMPONENTES_INFRAESTRUCTURA, equivalencias: EQUIVALENCIAS_ARQUITECTURA };
  }
}

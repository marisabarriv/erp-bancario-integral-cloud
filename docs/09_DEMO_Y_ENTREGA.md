# 09 — Guion de demostración, entrega y sustentación

## 1. Guion de demo (8 a 10 minutos)

Usa dos ventanas: una normal y otra de incógnito, para cambiar de rol sin cerrar sesión.

| # | Rol | Acción | Qué mostrar (y qué decir) |
|---|---|---|---|
| 1 | — | Abrir `/arquitectura` | Las 4 capas (1 Entidades, 2 Adaptadores, 3 Casos de uso, 4 Infraestructura), los colores TOGAF y la tabla AWS ↔ Vercel/Supabase |
| 2 | asesor | Registrar un cliente y aprobar su KYC (UC-001) | El evento `ClienteVinculado` aparece en `/eventos` en vivo |
| 3 | asesor | Abrir una cuenta de ahorro (UC-002) | Número generado; evento `CuentaAbierta` |
| 4 | cajero | Depositar 2.000.000 por el canal oficina (UC-010) | El **stepper**: registrar → validar → contabilizar → auditar |
| 5 | cajero | Retirar un monto mayor al saldo | Queda **rechazada** por "Saldo insuficiente" y aun así queda auditada |
| 6 | cajero | Depositar 15.000.000 | Se genera una **alerta AML**; el oficial de riesgos la ve en `/riesgos` (UC-013) |
| 7 | cliente | Solicitar un crédito de libre inversión de 10 M a 24 meses (UC-006) | El simulador de cuota francesa (regla de la Capa 1) |
| 8 | analista | Evaluar el crédito (UC-007) | El score y la aprobación; evento `CreditoAprobado` |
| 9 | cajero | Desembolsar (UC-008) | La tabla de amortización y el abono en la cuenta |
| 10 | cliente | Pagar la cuota 1 (UC-010) | La cuota queda pagada; evento `PagoRecaudoRegistrado` |
| 11 | director | `/contabilidad` (UC-012) | **Débitos = créditos**: la partida doble cuadra |
| 12 | director | `/bi` (UC-018) | KPIs y gráficas por canal y por día |
| 13 | auditor | `/auditoria` (UC-019) | Cada paso con su usuario, rol y hora |
| 14 | admin | Desactivar el canal `movil` (UC-020) y operar por móvil | Se rechaza con "Canal movil inactivo" |

## 2. Qué entregar

1. **Link de la app en Vercel** (producción).
2. **Rama de GitHub**, por ejemplo `prototipo-final`, con un README que incluya:
   - la descripción, la URL y el stack;
   - el mapa de carpetas Clean ↔ capas;
   - los usuarios demo (solo los correos);
   - cómo ejecutarla en local.
3. Si el profesor lo pide, los correos y la contraseña de prueba **en el mensaje de entrega**, no en el repositorio.
4. La parte 1 ya está lista: `entregables_parte1/Informe_ERP_Bancario_Integral_Cloud.pdf`.

## 3. Preguntas probables en la sustentación (y respuesta corta)

- **¿Dónde está Clean Architecture en el código?**
  En `src/domain` (entidades y reglas puras, sin frameworks), `src/application` (casos de uso y puertos),
  `src/adapters` (controladores, repositorios Supabase y presentadores) y `src/infrastructure` (Supabase y Next.js).
  La regla de dependencia apunta hacia el dominio.
- **¿Por qué numeraron así las capas?**
  Fue una decisión del equipo: 1 Entidades, 2 Adaptadores, 3 Casos de uso, 4 Infraestructura. Las dependencias
  respetan la regla de Clean de la diapositiva 26: infraestructura → adaptadores → casos de uso → entidades.
- **¿Cómo garantizan "registrada, validada, contabilizada y auditada"?**
  Con la función transaccional `_operacion`, que hace los 4 pasos en una sola transacción ACID. Además, la RLS
  impide escribir fuera de las RPC.
- **¿Dónde está el Event Streaming?**
  En la tabla `eventos` (patrón outbox), con Supabase Realtime para el consumo en vivo. En la arquitectura objetivo
  es Kafka (diagrama 07 de la parte 1).
- **¿Y la seguridad?**
  Supabase Auth (JWT), roles en `perfiles`, Row Level Security en todas las tablas (Zero Trust y mínimo privilegio)
  y auditoría de cada acción.
- **¿Cómo escala a 260.000 clientes y 5 ciudades?**
  El prototipo corre en Vercel (edge y autoescalado) y Supabase administrado. La arquitectura objetivo usa
  Kubernetes multi-AZ, Aurora con réplicas y Kafka (diagrama 13).
- **¿Qué es simulado?**
  UC-016 y UC-017, que se documentan en `/infraestructura`; los backups los hace Supabase automáticamente.

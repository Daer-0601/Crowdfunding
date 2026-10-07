# Contrato propuesto de Recompensas (campañas)

> **Estado: PROPUESTO — los endpoints NO están disponibles.**
> No existen rutas HTTP, repositorio Prisma ni tabla `campaign_rewards` en la BD.
> Lo implementado es dominio, puerto, casos de uso, DTOs y pruebas en
> `backend/src/campaigns`. Nada está registrado en `CampaignsModule`.

## 1. Recurso `CampaignReward`

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `string` (UUID v4) | Generado por el servidor al crear. Estable: editar conserva el id. |
| `campaignId` | `string` (UUID) | Campaña dueña. No cambia. |
| `title` | `string` | Obligatorio, 1–120 caracteres tras `trim`. |
| `description` | `string` | Obligatoria, 1–500 caracteres tras `trim`. |
| `minimumContribution` | `number` | Mayor a 0, máximo 2 decimales. Sin otro mínimo monetario. |
| `currency` | `string` | Tomada de la campaña (hoy `BOB`). No se guarda por recompensa. |
| `quantityTotal` | `number \| null` | Cupo total. Entero > 0, o `null` = ilimitado. **No es "cupos disponibles".** |
| `estimatedDeliveryOn` | `string` (`YYYY-MM-DD`) | Fecha sin hora. Al crear no puede ser anterior a hoy en `America/La_Paz`. |
| `createdAt`, `updatedAt` | `string` (ISO-8601) | Timestamps del servidor. |

**Campos que NO existen todavía** (dependen de BD y de Aportes; no inventar valores):

- `quantityClaimed` (adjudicados) y cupos restantes: no se devuelven. No asumir `0`.
- Disponibilidad real para seleccionar (agotada / activa): no definida.
- `isActive`, orden de visualización, imagen: pendientes de definición.

## 2. Operaciones propuestas

Base: `/campaigns/:campaignId/rewards`. Errores comunes:
`400` entrada inválida · `403` sin permiso · `404` campaña o recompensa inexistente
(o recompensa de otra campaña) · `409` estado incompatible.

### Listar — `GET /campaigns/:campaignId/rewards`

- Autenticación opcional (`OptionalJwtAuthGuard`, como `GET /campaigns/:id`).
- Campaña `published`: lectura pública.
- Otros estados: solo dueño o admin; si no, `403`.
- Respuesta `200`: `CampaignReward[]`, ordenadas por creación (más antigua primero).
- Las recompensas cuya fecha estimada ya pasó **se siguen devolviendo**.

### Crear — `POST /campaigns/:campaignId/rewards`

- Rol `creator`, dueño de la campaña.
- Campaña editable (`draft` o `changes_requested`), si no `409`.
- Campaña de tipo `reward`, si no `409`. Preventa: pendiente.

```json
{
  "title": "Kit de semillas",
  "description": "Semillas nativas para iniciar un huerto en casa.",
  "minimumContribution": 50,
  "quantityTotal": null,
  "estimatedDeliveryOn": "2026-12-15"
}
```

`quantityTotal` es obligatorio como clave: enviar `null` para ilimitado.
Respuesta `201`: `CampaignReward` con el `id` generado por el servidor.

### Editar — `PATCH /campaigns/:campaignId/rewards/:rewardId`

- Mismos requisitos que crear (dueño, editable, tipo `reward`).
- La recompensa debe pertenecer a `campaignId`, si no `404`.
- Campos omitidos se conservan; `quantityTotal: null` = ilimitado; el `id` no cambia.
- `estimatedDeliveryOn` solo se valida contra hoy si **cambia** respecto de la guardada.
  Omitida o igual: se conserva aunque ya haya pasado.

```json
{ "title": "Kit ampliado", "quantityTotal": 50 }
```

Respuesta `200`: `CampaignReward` actualizado.

### Quitar — `DELETE /campaigns/:campaignId/rewards/:rewardId`

- Dueño, campaña editable y recompensa de esa campaña.
- **No** exige tipo `reward` (permite limpiar recompensas tras cambiar el tipo).
- Respuesta `204`.

## 3. Datos para Aportes (selección y checkout)

Para mostrar y seleccionar una recompensa, Aportes puede usar del listado:
`id`, `campaignId`, `title`, `description`, `minimumContribution`, `currency`,
`quantityTotal`, `estimatedDeliveryOn`.

Para conservar la selección durante el checkout basta con `campaignId` + `rewardId`
(ambos UUID estables del servidor) más el monto elegido por el patrocinador.

**A acordar con Aportes antes de implementar** (no decidido en este hito):

- Si el aporte guarda `reward_id` y valida en el servidor que la recompensa
  pertenezca a la campaña y que el monto sea ≥ `minimumContribution`.
- Cuándo se adjudica un cupo (`quantity_claimed`): al confirmar el pago, con
  reserva previa o de otra forma; expiración de reservas; concurrencia.
- Qué se muestra cuando `quantityTotal` está agotado y quién lo calcula.
- Si el aporte guarda una copia (snapshot) de título/monto de la recompensa.
- **Política de borrado y edición de recompensas vinculadas a aportes: PENDIENTE.**
  Este hito no la define ni la implementa. Los casos de uso actuales solo operan
  sobre campañas `draft`/`changes_requested`; eso es una restricción vigente del
  flujo de Campañas, no una política para recompensas con aportes.
- Entrega de recompensas (`reward_fulfillments`).

## 4. Pendiente para conectar de extremo a extremo

1. **Prisma / BD (DB Master)**: crear `campaign_rewards` y, si se acuerda,
   `contributions.reward_id`. La BD de desarrollo actual tampoco tiene
   `contributions`, `campaign_updates` ni tablas de finanzas declaradas en
   `schema.prisma`. Tras cambiar el schema hay que ejecutar `prisma generate`
   para que el build compile.
2. **Repositorio Prisma** que implemente `CampaignRewardRepositoryPort`. Conversión
   de nombres: `minimumContribution` ↔ `min_amount` (decimal → number),
   `quantityTotal` ↔ `quantity_total`, `estimatedDeliveryOn` ↔ `estimated_delivery_on`
   (`@db.Date`, convertir en UTC para no desplazar el día).

   Preguntas para DB Master (confirmación, no cambios obligatorios):
   - El DBML de `campaign_rewards` no incluye `updated_at`, y el dominio expone
     `updatedAt`. ¿Se agrega la columna o el adaptador lo resuelve de otra forma?
   - El DBML incluye `currency` por recompensa; este contrato toma la moneda de la
     campaña. ¿Se mantiene así?
   - El límite vigente del título es 120 (dominio, DTO y frontend) y cabe en el
     `varchar(200)` del DBML. Ampliarlo sería un cambio aparte que no forma parte
     de este hito.
3. **Controlador y registro**: rutas de la sección 2 en `CampaignController` usando
   `CreateCampaignRewardHttpDto` / `UpdateCampaignRewardHttpDto` (ya preparados), y
   registrar el puerto con su adaptador Prisma y los cuatro casos de uso en
   `CampaignsModule`.
4. **Frontend**: cliente API; guardar recompensas tras crear la campaña y recuperarlas
   al reabrir el borrador. Reemplazar los ids locales del wizard por el `id` devuelto
   por el servidor. Renombrar `availableQuantity` → `quantityTotal` y
   `estimatedDelivery` → `estimatedDeliveryOn` en el mapeo.
5. **Revisión administrativa y detalle público**: mostrar el listado; evaluar una nota
   por sección `rewards` en la revisión (cambia el DTO de revisión).
6. **Integración con Aportes** según lo acordado en la sección 3.

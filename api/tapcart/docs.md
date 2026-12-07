# Tapcart

- [Developer docs](https://dev.tapcart.com)
- [API auth](https://dev.tapcart.com/reference/api-setup-and-auth)
- [Insights API](https://dev.tapcart.com/reference/insights-api)
- [Push API](https://dev.tapcart.com/reference/push-api)
- [Client APIs (App Studio)](https://dev.tapcart.com/reference/llms.txt)

HTTPS JSON under `https://api.tapcart.com`. Merchant/server integrations use either `Authorization: Bearer <accessToken>` or an `api-key` header. Push calls also expect `partner-name` (commonly `merchant`) and often `app-id`.

**Insights:** `POST /insights-pro/v2/metrics` with `metricType`, `appId`, date range, `timezone`, and optional `granularity` for time-series metrics.

**Push:** `POST /push/custom-segment` to schedule or send a segment push.

**Client / App Studio:** REST under `/client/...` for components, block templates, blocks, layouts, and dependencies (read/write scopes vary by endpoint).

**Webhooks (dashboard-configured, not request/response clients):** clickstream and mobile event streams deliver shopper/app events to a merchant HTTPS endpoint.

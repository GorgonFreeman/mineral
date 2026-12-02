# Klaviyo

- [API reference](https://developers.klaviyo.com/en/reference/api_overview)
- [Get started / auth](https://developers.klaviyo.com/en/docs/get_started)
- [API versioning](https://developers.klaviyo.com/en/docs/api_versioning_and_deprecation_policy)
- [OpenAPI spec](https://developers.klaviyo.com/en/docs/introduction_to_the_openapi_specification) (linked from reference)

Single host for server-side calls: `https://a.klaviyo.com/api/…`. Legacy v1/v2 APIs are retired (410 after June 2024); use **date-versioned** revisions on every request.

**Auth (private `/api` endpoints):** header `Authorization: Klaviyo-API-Key <private_api_key>`. Keys are scoped (read-only / full / custom); scopes cannot be changed on an existing key. OAuth is available for partners but private-key server-to-server is the usual integration shape.

**Versioning:** required header `revision: YYYY-MM-DD` (e.g. `2026-10-15`). SDK releases track a revision; mismatched revision returns an error.

**Payload shape:** [JSON:API](https://jsonapi.org/) — `data` with `type` and `attributes` (and often `relationships`). Request bodies use the same structure. Responses use `links` for pagination.

**Pagination:** cursor-based `page[cursor]` from the top-level `links.next` / `links.prev` URLs in list responses.

**Filtering / sorting:** `filter` and `sort` query params where supported per endpoint; sparse fieldsets via `fields[resource]=…` and `include=…`.

**Rate limits:** per-account fixed window (burst + steady); `429` when exceeded. Retry-after style backoff is appropriate.

**Client-only `/client` endpoints:** public company ID as `company_id` query param — limited to creation-only, no sensitive reads; prefer `/api` from mineral/geode.

**Common resource groups:** Profiles, Lists, Segments, Events, Metrics, Campaigns, Flows, Catalogs, Coupons, Templates, Webhooks, Reporting (see reference browse-by-resource list).
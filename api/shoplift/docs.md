# Shoplift

- [Public API reference](https://docs.shoplift.ai/api-reference)
- [Overview](https://docs.shoplift.ai/api-reference/public-api-1/shoplift-api/overview)
- [API key](https://docs.shoplift.ai/api-reference/public-api-1/shoplift-api/shoplift-api-key)

HTTPS JSON under `https://app.shoplift.ai/api/public/v1`. Authenticate with `Authorization: Bearer sl_live_<api_key>` (store-scoped; one active key per store). Rate limit is 60 requests per minute.

**Tests / personalizations:** create drafts, then launch, pause, resume, or end; pull live results (lift, Bayesian win probabilities, daily history). List endpoints are page/`perPage` paginated and filterable by `status`.

**Campaigns:** create and manage campaigns, assign/unassign tests, activate or complete (complete may require a confirmation token when live/scheduled tests would end). Plan-gated.

**Audiences & tags:** custom audiences (country/channel/UTM/URL/referrer rules; optional Klaviyo segment/list tokens via `/klaviyo-groups`) and a store tag library referenced by `tagIds` on tests.

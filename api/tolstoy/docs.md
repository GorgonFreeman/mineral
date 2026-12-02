# Tolstoy

- [Developer hub](https://developers.gotolstoy.com/welcome)
- [OpenAPI spec](https://www.gotolstoy.com/openapi.json)
- [CLI reference](https://developers.gotolstoy.com/agents/reference/cli-commands) (`@tolstoy-ai/cli` on npm)
- [Webhooks](https://developers.gotolstoy.com/webhooks/add-webhook)

HTTPS JSON APIs under `https://api.gotolstoy.com` (and some workspace/oauth surfaces on `https://apilb.gotolstoy.com`). Most workspace APIs are **POST** with a JSON body, not REST paths with verbs on resources.

**Auth:** `Authorization: Bearer <workspace_access_token>`. Obtain a token via OAuth 2.0 (authorization server `https://apilb.gotolstoy.com/mcp/v1`, scope `workspace`), or create a workspace API key in Tolstoy settings and exchange it at `POST /account-service/authenticateCliApiKey` with header `X-CLI-API-Key`. Many calls also require workspace `appKey` in the JSON body; product/catalog calls use `appUrl` (the connected Shopify store domain from `POST /account-service/listStores`).

**Products (Shopify mirror in Tolstoy):** `POST /products-service/*` — `getProduct`, `getProductMedia`, `searchProductsCursor` (cursor in response as `nextCursor`), `getProductsCount`, `getCollections`, `getCollectionProducts`, etc. Product IDs are Shopify numeric **external** product IDs.

**Video / VOD:** `POST /video-service/*` — e.g. `searchVodAssetsByProductId`, `getVodLabels`, `listViews` (dynamic playlists with `conditionExpression`).

**Studio:** `POST /studio/*` — draft asset counts and asset comments.

**Webhooks:** `POST https://api.gotolstoy.com/webhooks` with bearer auth; events include `response_summary`, `collected_info`, `conversion`.

Storefront widget/analytics are separate (Tolstoy SDK on CDN, chat assistant hooks); the developer API above aligns with the published OpenAPI and CLI.
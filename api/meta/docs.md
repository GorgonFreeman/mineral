# Meta — Instagram Graph API (business)

- [Instagram Platform overview](https://developers.facebook.com/docs/instagram-platform)
- [IG User](https://developers.facebook.com/docs/instagram-api/reference/ig-user)
- [IG Media](https://developers.facebook.com/docs/instagram-api/reference/ig-media)
- [Media insights](https://developers.facebook.com/docs/instagram-api/reference/ig-media/insights)
- [Graph API versioning](https://developers.facebook.com/docs/graph-api/guides/versioning)

HTTPS JSON at `https://graph.facebook.com/{version}/…` (default version in `meta.constants.js`). Instagram Business / Creator accounts use the **Instagram Graph API** surface on Graph API — not the consumer Basic Display API.

**Auth:** a User access token with `instagram_basic`, `instagram_manage_insights`, and related permissions (often a long-lived token tied to a Facebook user who admins the connected Facebook Page). Mineral passes the token as the `access_token` query parameter on every request.

**Account id:** IG User node id (`INSTAGRAM_BUSINESS_ACCOUNT_ID` in creds), discoverable via `GET /{page-id}?fields=instagram_business_account` when you have a Page token.

**Pagination:** list edges return `{ data: […], paging: { cursors: { after }, next } }`. Handlers use cursor param `after` for the next page.

**Versioning:** Graph API version in the URL path (`v21.0`, etc.). Creds may set `API_VERSION`; handlers accept `options.apiVersion` to override per call.
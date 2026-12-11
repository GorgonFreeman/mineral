# Google (Workspace APIs)

Service account auth via `SERVICE_ACCOUNT_JSON` on the `google` creds path. Uses [`googleapis`](https://github.com/googleapis/google-api-nodejs-client).

- [Sheets API](https://developers.google.com/workspace/sheets/api/reference/rest)
- [Drive API](https://developers.google.com/workspace/drive/api/reference/rest/v3)
- [Calendar API](https://developers.google.com/workspace/calendar/api/v3/reference)
- [Analytics Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/rest)
- [Gmail API](https://developers.google.com/gmail/api/reference/rest) (settings / messages via domain-wide delegation + `subject`)
- [Admin SDK Directory API](https://developers.google.com/workspace/admin/directory/reference/rest/v1/users) (Workspace users via domain-wide delegation; `subject` must be an admin)

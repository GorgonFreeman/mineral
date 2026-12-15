// https://cloud.google.com/logging/docs/reference/v2/rest/v2/entries/list
// Lists Cloud Logging entries across projects matching a Logging query language filter

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleCloudClient, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['projectIds', (ids) => Array.isArray(ids) && ids.length > 0],
  ['filter', (f) => typeof f === 'string' && f.length > 0],
]);

const googlecloudLogEntriesGet = async (
  credsPayload,
  projectIds,
  filter, // e.g. 'resource.type="cloud_run_revision" AND resource.labels.service_name="mysvc"'
  {
    days = 30, // ANDed with the filter as a timestamp lower bound, unless the filter already has one
    orderBy = 'timestamp asc',
    limit = 10000,
    pageSize = 1000,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    projectIds,
    filter,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleCloudClient(credsPayload, 'logging', 'v2');

  if (error) {
    return error;
  }

  const since = new Date(Date.now() - days * 86400000).toISOString();
  const fullFilter = filter.includes('timestamp')
    ? filter
    : `(${ filter }) AND timestamp >= "${ since }"`;

  return googleApiCall(async () => {
    const entries = [];
    let pageToken;
    do {
      const { data } = await client.entries.list({
        requestBody: {
          resourceNames: projectIds.map((id) => `projects/${ id }`),
          filter: fullFilter,
          orderBy,
          pageSize: Math.min(pageSize, limit - entries.length),
          ...pageToken && { pageToken },
        },
      });
      entries.push(...(data.entries ?? []));
      pageToken = data.nextPageToken;
    } while (pageToken && entries.length < limit);
    return {
      filter: fullFilter,
      count: entries.length,
      truncated: Boolean(pageToken),
      entries,
    };
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudLogEntriesGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudLogEntriesGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "projectIds": ["dr-dooms-dungeon"],
    "filter": "resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"doomsdayexpressionsofinterest\"",
    "options": { "days": 7 }
  }'
*/

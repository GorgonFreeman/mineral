// Finds Cloud Billing export tables (gcp_billing_export_*) in BigQuery
// https://cloud.google.com/billing/docs/how-to/export-data-bigquery-tables

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleBigquery, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['projectIds', (ids) => Array.isArray(ids) && ids.length > 0],
]);

const listAll = async (fn, key) => {
  const items = [];
  let pageToken;
  do {
    const { data } = await fn(pageToken);
    items.push(...(data[key] ?? []));
    pageToken = data.nextPageToken;
  } while (pageToken);
  return items;
};

const googlecloudBillingExportTablesGet = async (
  credsPayload,
  projectIds,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    projectIds,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleBigquery(credsPayload);

  if (error) {
    return error;
  }

  return googleApiCall(async () => {
    const tables = [];
    const errors = [];
    for (const projectId of projectIds) {
      try {
        const datasets = await listAll(
          (pageToken) => client.datasets.list({ projectId, maxResults: 1000, ...pageToken && { pageToken } }),
          'datasets',
        );
        for (const dataset of datasets) {
          const { datasetId } = dataset.datasetReference;
          const datasetTables = await listAll(
            (pageToken) => client.tables.list({ projectId, datasetId, maxResults: 1000, ...pageToken && { pageToken } }),
            'tables',
          );
          for (const table of datasetTables) {
            const { tableId } = table.tableReference;
            if (tableId.startsWith('gcp_billing_export')) {
              tables.push({
                projectId,
                datasetId,
                tableId,
                fullId: `${ projectId }.${ datasetId }.${ tableId }`,
                type: tableId.startsWith('gcp_billing_export_resource') ? 'detailed' : 'standard',
              });
            }
          }
        }
      } catch (err) {
        errors.push({ projectId, message: err.message });
      }
    }
    return { tables, errors };
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudBillingExportTablesGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudBillingExportTablesGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "projectIds": ["team-rocket-cloud"]
  }'
*/

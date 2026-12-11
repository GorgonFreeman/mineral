// Queries a Cloud Billing BigQuery export and returns spend grouped by service / project / sku
// https://cloud.google.com/billing/docs/how-to/bq-examples

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleBigquery, googleApiCall } = require('../google/google.utils');

const GROUP_COLUMNS = {
  service: 'service.description',
  project: 'project.id',
  sku: 'sku.description',
  month: 'invoice.month',
  location: 'location.location',
  resource: 'resource.name', // detailed (resource-level) export only
};

const exportTableValidator = (table) => typeof table === 'string' && /^[\w-]+\.\w+\.\w+$/.test(table);

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['exportTable', exportTableValidator],
]);

const googlecloudBillingCostsGet = async (
  credsPayload,
  exportTable,
  {
    startDate, // YYYY-MM-DD, default 30 days ago
    endDate, // YYYY-MM-DD (exclusive), default tomorrow
    groupBy = ['service'],
    limit = 100,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    exportTable,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const groups = (Array.isArray(groupBy) ? groupBy : [groupBy]).filter((g) => GROUP_COLUMNS[g]);
  if (!groups.length) {
    return {
      ok: false,
      error: { code: 'INVALID_ARGS', message: `groupBy must use: ${ Object.keys(GROUP_COLUMNS).join(', ') }` },
    };
  }

  const { client, error } = await getGoogleBigquery(credsPayload);

  if (error) {
    return error;
  }

  const projectId = exportTable.split('.')[0];
  const selectCols = groups.map((g) => `${ GROUP_COLUMNS[g] } AS ${ g }`).join(', ');
  const groupCols = groups.join(', ');

  const query = `
    SELECT
      ${ selectCols },
      currency,
      ROUND(SUM(cost), 2) AS cost,
      ROUND(SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c), 0)), 2) AS credits,
      ROUND(SUM(cost) + SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c), 0)), 2) AS netCost
    FROM \`${ exportTable }\`
    WHERE usage_start_time >= TIMESTAMP(@startDate)
      AND usage_start_time < TIMESTAMP(@endDate)
    GROUP BY ${ groupCols }, currency
    HAVING ABS(cost) >= 0.01 OR ABS(credits) >= 0.01
    ORDER BY netCost DESC
    LIMIT @limit
  `;

  const day = 24 * 60 * 60 * 1000;
  const isoDate = (d) => d.toISOString().slice(0, 10);
  const start = startDate ?? isoDate(new Date(Date.now() - 30 * day));
  const end = endDate ?? isoDate(new Date(Date.now() + day));

  return googleApiCall(async () => {
    const { data } = await client.jobs.query({
      projectId,
      requestBody: {
        query,
        useLegacySql: false,
        timeoutMs: 60000,
        parameterMode: 'NAMED',
        queryParameters: [
          { name: 'startDate', parameterType: { type: 'STRING' }, parameterValue: { value: start } },
          { name: 'endDate', parameterType: { type: 'STRING' }, parameterValue: { value: end } },
          { name: 'limit', parameterType: { type: 'INT64' }, parameterValue: { value: String(limit) } },
        ],
      },
    });
    const fields = data.schema?.fields?.map((f) => f.name) ?? [];
    const rows = (data.rows ?? []).map((row) => Object.fromEntries(
      row.f.map((cell, i) => {
        const name = fields[i];
        const numeric = ['cost', 'credits', 'netCost'].includes(name);
        return [name, numeric ? Number(cell.v) : cell.v];
      }),
    ));
    const totalNetCost = Math.round(rows.reduce((sum, r) => sum + r.netCost, 0) * 100) / 100;
    return { startDate: start, endDate: end, groupBy: groups, totalNetCost, rows };
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudBillingCostsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudBillingCostsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "exportTable": "team-rocket-cloud.billing_export.gcp_billing_export_v1_012345_6789AB_CDEF01",
    "options": {
      "startDate": "2026-11-01",
      "endDate": "2026-12-01",
      "groupBy": ["service", "project"],
      "limit": 50
    }
  }'
*/

// https://cloud.google.com/monitoring/api/ref_v3/rest/v3/projects.timeSeries/list
// Sums a Cloud Monitoring metric over a window, grouped by labels, across projects
// e.g. run.googleapis.com/container/billable_instance_time grouped by resource.label.service_name

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleCloudClient, mapWithConcurrency, googleApiCall } = require('../google/google.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['projectIds', (ids) => Array.isArray(ids) && ids.length > 0],
  ['metricType', (m) => typeof m === 'string' && m.includes('/')],
]);

const pointValue = (value) => {
  if (value.int64Value !== undefined) {
    return Number(value.int64Value);
  }
  if (value.doubleValue !== undefined) {
    return value.doubleValue;
  }
  if (value.distributionValue) {
    // sum of a distribution = mean * count
    const { count = 0, mean = 0 } = value.distributionValue;
    return Number(count) * mean;
  }
  return 0;
};

const googlecloudMetricSumGet = async (
  credsPayload,
  projectIds,
  metricType,
  {
    days = 30,
    groupBy = [], // e.g. ['resource.label.service_name', 'resource.label.location']
    filter, // extra filter, ANDed with the metric type
    aligner = 'ALIGN_DELTA',
    reducer = 'REDUCE_SUM', // null for distribution metrics
    concurrency = 8,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    projectIds,
    metricType,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleCloudClient(credsPayload, 'monitoring', 'v3');

  if (error) {
    return error;
  }

  const endTime = new Date();
  const startTime = new Date(endTime.getTime() - days * 86400000);
  const fullFilter = `metric.type = "${ metricType }"${ filter ? ` AND ${ filter }` : '' }`;

  return googleApiCall(async () => {
    const rows = [];
    const errors = [];
    await mapWithConcurrency(projectIds, concurrency, async (projectId) => {
      const totals = new Map();
      let pageToken;
      try {
        do {
          const { data } = await client.projects.timeSeries.list({
            name: `projects/${ projectId }`,
            filter: fullFilter,
            'interval.startTime': startTime.toISOString(),
            'interval.endTime': endTime.toISOString(),
            'aggregation.alignmentPeriod': `${ days * 86400 }s`,
            'aggregation.perSeriesAligner': aligner,
            ...reducer && { 'aggregation.crossSeriesReducer': reducer },
            ...reducer && groupBy.length && { 'aggregation.groupByFields': groupBy },
            view: 'FULL',
            pageSize: 10000,
            ...pageToken && { pageToken },
          });
          for (const series of data.timeSeries ?? []) {
            const labels = { ...series.resource?.labels, ...series.metric?.labels };
            const keyLabels = groupBy.length
              ? Object.fromEntries(groupBy.map((g) => [g.split('.').pop(), labels[g.split('.').pop()]]))
              : {};
            const key = JSON.stringify(keyLabels);
            const sum = (series.points ?? []).reduce((acc, pt) => acc + pointValue(pt.value), 0);
            totals.set(key, (totals.get(key) ?? 0) + sum);
          }
          pageToken = data.nextPageToken;
        } while (pageToken);
        for (const [key, value] of totals) {
          rows.push({ projectId, ...JSON.parse(key), value: Math.round(value * 1000) / 1000 });
        }
      } catch (err) {
        errors.push({ projectId, message: err.message });
      }
    });
    rows.sort((a, b) => b.value - a.value);
    return {
      metricType,
      days,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      count: rows.length,
      rows,
      errors,
    };
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlecloudMetricSumGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlecloudMetricSumGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "projectIds": ["team-rocket-cloud"],
    "metricType": "run.googleapis.com/container/billable_instance_time",
    "options": {
      "days": 30,
      "groupBy": ["resource.label.service_name", "resource.label.location"]
    }
  }'
*/

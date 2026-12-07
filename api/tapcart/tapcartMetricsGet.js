// https://dev.tapcart.com/reference/insights-api

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const metricsQueryValidator = (metricsQuery) => {
  return valueProvided(metricsQuery?.metricType)
    && valueProvided(metricsQuery?.startTimestamp)
    && valueProvided(metricsQuery?.endTimestamp)
    && valueProvided(metricsQuery?.timezone);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['metricsQuery', metricsQueryValidator],
]);

const tapcartMetricsGet = async (
  credsPayload,
  metricsQuery,
  {
    appId,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    metricsQuery,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const {
    metricType,
    startTimestamp,
    endTimestamp,
    timezone,
    granularity,
    appId: metricsQueryAppId,
  } = metricsQuery;

  const appIdResponse = await resolveAppIdFromCreds({
    appId: appId || metricsQueryAppId,
    credsPayload,
  });
  if (!appIdResponse.ok) {
    return appIdResponse;
  }
  ({ data: appId } = appIdResponse);

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/insights-pro/v2/metrics',
      body: {
        metricType,
        appId,
        startTimestamp,
        endTimestamp,
        timezone,
        ...valueProvided(granularity) && { granularity },
      },
    },
    context: {
      credsPayload,
      appId,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tapcartMetricsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartMetricsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "metricsQuery": {
      "metricType": "overview_sessions_by_time",
      "startTimestamp": "2024-01-01T00:00:00Z",
      "endTimestamp": "2024-02-01T00:00:00Z",
      "timezone": "America/New_York",
      "granularity": "day"
    }
  }'
*/

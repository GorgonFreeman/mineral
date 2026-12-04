// https://developers.facebook.com/docs/instagram-api/reference/ig-media/insights

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { metaClient } = require('../meta/meta.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['mediaId'],
  ['metric', valueProvided],
]);

const metaInstagramMediaInsightsGet = async (
  credsPayload,
  mediaId,
  metric,
  {
    period,
    apiVersion,
    fetchClient = metaClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    mediaId,
    metric,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const metricParam = Array.isArray(metric) ? metric.join(',') : metric;

  const response = await fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/${ mediaId }/insights`,
      params: {
        metric: metricParam,
        ...(period && { period }),
      },
    },
    context: {
      credsPayload,
      apiVersion,
    },
  });

  if (!response?.ok) {
    return response;
  }

  return {
    ok: true,
    data: response.data,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  metaInstagramMediaInsightsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/metaInstagramMediaInsightsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "meta" },
    "mediaId": "17895695668004550",
    "metric": "reach,impressions,engagement,saved"
  }'
*/
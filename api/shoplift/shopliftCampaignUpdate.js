// https://docs.shoplift.ai/api-reference/public-api/update-campaign

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const campaignPayloadValidator = (campaignPayload) => {
  return valueProvided(campaignPayload)
    && typeof campaignPayload === 'object';
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['campaignId'],
  ['campaignPayload', campaignPayloadValidator],
]);

const shopliftCampaignUpdate = async (
  credsPayload,
  campaignId,
  campaignPayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    campaignId,
    campaignPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'patch',
      url: `/campaigns/${ campaignId }`,
      body: campaignPayload,
    },
    context: {
      credsPayload,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopliftCampaignUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCampaignUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "campaignId": "123e4567-e89b-12d3-a456-426614174000",
    "campaignPayload": {
      "name": "BFCM 2026 refreshed"
    }
  }'
*/

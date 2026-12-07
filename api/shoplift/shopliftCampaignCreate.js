// https://docs.shoplift.ai/api-reference/public-api/create-campaign

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const campaignPayloadValidator = (campaignPayload) => {
  return valueProvided(campaignPayload)
    && typeof campaignPayload === 'object'
    && valueProvided(campaignPayload?.name);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['campaignPayload', campaignPayloadValidator],
]);

const shopliftCampaignCreate = async (
  credsPayload,
  campaignPayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    campaignPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/campaigns',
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
  shopliftCampaignCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCampaignCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "campaignPayload": {
      "name": "BFCM 2026",
      "objective": null,
      "goal": null
    }
  }'
*/

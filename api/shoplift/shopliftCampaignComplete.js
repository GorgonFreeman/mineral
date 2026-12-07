// https://docs.shoplift.ai/api-reference/public-api/complete-campaign

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['campaignId'],
]);

const shopliftCampaignComplete = async (
  credsPayload,
  campaignId,
  {
    confirmationToken,
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    campaignId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: `/campaigns/${ campaignId }/complete`,
      ...(valueProvided(confirmationToken) && {
        body: { confirmationToken },
      }),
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
  shopliftCampaignComplete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCampaignComplete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "campaignId": "123e4567-e89b-12d3-a456-426614174000",
    "options": {
      "confirmationToken": "optional-token-from-409"
    }
  }'
*/

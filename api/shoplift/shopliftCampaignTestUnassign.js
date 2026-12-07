// https://docs.shoplift.ai/api-reference/public-api/unassign-test-from-campaign

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['campaignId'],
  ['testId'],
]);

const shopliftCampaignTestUnassign = async (
  credsPayload,
  campaignId,
  testId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    campaignId,
    testId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'delete',
      url: `/campaigns/${ campaignId }/tests/${ testId }`,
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
  shopliftCampaignTestUnassign,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCampaignTestUnassign" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "campaignId": "123e4567-e89b-12d3-a456-426614174000",
    "testId": "123e4567-e89b-12d3-a456-426614174001"
  }'
*/

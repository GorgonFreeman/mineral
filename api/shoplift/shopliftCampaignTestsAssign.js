// https://docs.shoplift.ai/api-reference/public-api/assign-tests-to-campaign

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const testIdsValidator = (testIds) => {
  return Array.isArray(testIds) && testIds.length > 0;
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['campaignId'],
  ['testIds', testIdsValidator],
]);

const shopliftCampaignTestsAssign = async (
  credsPayload,
  campaignId,
  testIds,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    campaignId,
    testIds,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: `/campaigns/${ campaignId }/tests`,
      body: { testIds },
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
  shopliftCampaignTestsAssign,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCampaignTestsAssign" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "campaignId": "123e4567-e89b-12d3-a456-426614174000",
    "testIds": [
      "123e4567-e89b-12d3-a456-426614174001"
    ]
  }'
*/

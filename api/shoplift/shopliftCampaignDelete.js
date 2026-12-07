// https://docs.shoplift.ai/api-reference/public-api/delete-campaign

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['campaignId'],
]);

const shopliftCampaignDeleteSingle = async (
  credsPayload,
  campaignId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'delete',
      url: `/campaigns/${ campaignId }`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftCampaignDelete = async (
  credsPayload,
  campaignId,
  {
    queueRunOptions,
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

  return actionSingleOrMultiple(
    campaignId,
    shopliftCampaignDeleteSingle,
    (campaignIdItem) => ({
      args: [credsPayload, campaignIdItem, { fetchClient }],
    }),
    {
      ...(queueRunOptions ? { queueRunOptions } : {}),
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopliftCampaignDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCampaignDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "campaignId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/

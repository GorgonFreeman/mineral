// https://docs.shoplift.ai/api-reference/public-api/list-campaign-goals

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const shopliftCampaignGoalsGet = async (
  credsPayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const response = await fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: '/campaigns/goals',
    },
    context: {
      credsPayload,
    },
  });

  if (!response?.ok) {
    return response;
  }

  return {
    ok: true,
    data: response.data?.goals ?? response.data,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopliftCampaignGoalsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCampaignGoalsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" }
  }'
*/

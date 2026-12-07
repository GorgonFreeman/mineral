// https://docs.shoplift.ai/api-reference/public-api/list-active-campaigns

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const shopliftCampaignsActiveGet = async (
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
      url: '/campaigns/active',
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
    data: response.data?.campaigns ?? response.data,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopliftCampaignsActiveGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCampaignsActiveGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" }
  }'
*/

// https://docs.shoplift.ai/api-reference/public-api/list-tags

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const shopliftTagsGet = async (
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
      url: '/tags',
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
    data: response.data?.tags ?? response.data,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopliftTagsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTagsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" }
  }'
*/

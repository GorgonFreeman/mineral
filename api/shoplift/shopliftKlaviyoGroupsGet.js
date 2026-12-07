// https://docs.shoplift.ai/api-reference/public-api/list-klaviyo-segments-and-lists

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const shopliftKlaviyoGroupsGet = async (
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

  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: '/klaviyo-groups',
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
  shopliftKlaviyoGroupsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftKlaviyoGroupsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" }
  }'
*/

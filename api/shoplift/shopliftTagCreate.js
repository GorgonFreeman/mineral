// https://docs.shoplift.ai/api-reference/public-api/create-tag

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const tagPayloadValidator = (tagPayload) => {
  return valueProvided(tagPayload)
    && typeof tagPayload === 'object'
    && valueProvided(tagPayload?.name);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['tagPayload', tagPayloadValidator],
]);

const shopliftTagCreate = async (
  credsPayload,
  tagPayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    tagPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/tags',
      body: tagPayload,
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
  shopliftTagCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTagCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "tagPayload": {
      "name": "homepage"
    }
  }'
*/

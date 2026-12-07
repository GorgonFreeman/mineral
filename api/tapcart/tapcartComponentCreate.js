// https://dev.tapcart.com/reference/post_client-components

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { tapcartClient } = require('../tapcart/tapcart.utils');

const componentPayloadValidator = (componentPayload) => {
  return valueProvided(componentPayload?.key)
    || valueProvided(componentPayload?.label)
    || valueProvided(componentPayload?.code);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['componentPayload', componentPayloadValidator],
]);

const tapcartComponentCreate = async (
  credsPayload,
  componentPayload,
  {
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    componentPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/client/components',
      body: componentPayload,
    },
    context: {
      credsPayload,
      appId: componentPayload?.owner?.id,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tapcartComponentCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartComponentCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "componentPayload": {
      "owner": { "type": "app", "id": "abc123" },
      "key": "ProductCard",
      "label": "Product Card",
      "code": "..."
    }
  }'
*/

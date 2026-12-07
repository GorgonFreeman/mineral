// https://dev.tapcart.com/reference/put_client-components-componentid

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { tapcartClient } = require('../tapcart/tapcart.utils');

const componentPayloadValidator = (componentPayload) => {
  return valueProvided(componentPayload)
    && typeof componentPayload === 'object';
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['componentId'],
  ['componentPayload', componentPayloadValidator],
]);

const tapcartComponentUpdate = async (
  credsPayload,
  componentId,
  componentPayload,
  {
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    componentId,
    componentPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'put',
      url: `/client/components/${ componentId }`,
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
  tapcartComponentUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartComponentUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "componentId": "comp_123",
    "componentPayload": {
      "label": "Product Card",
      "forceUpdate": true,
      "updateDescription": "Refresh styles"
    }
  }'
*/

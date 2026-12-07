// https://dev.tapcart.com/reference/put_client-blocktemplates-blocktemplateid

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { tapcartClient } = require('../tapcart/tapcart.utils');

const blockTemplatePayloadValidator = (blockTemplatePayload) => {
  return valueProvided(blockTemplatePayload)
    && typeof blockTemplatePayload === 'object';
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['blockTemplateId'],
  ['blockTemplatePayload', blockTemplatePayloadValidator],
]);

const tapcartBlockTemplateUpdate = async (
  credsPayload,
  blockTemplateId,
  blockTemplatePayload,
  {
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blockTemplateId,
    blockTemplatePayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'put',
      url: `/client/blockTemplates/${ blockTemplateId }`,
      body: blockTemplatePayload,
    },
    context: {
      credsPayload,
      appId: blockTemplatePayload?.owner?.id,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tapcartBlockTemplateUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartBlockTemplateUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "blockTemplateId": "bt_123",
    "blockTemplatePayload": {
      "label": "Countdown Banner",
      "forceUpdate": true,
      "updateDescription": "Bump version"
    }
  }'
*/

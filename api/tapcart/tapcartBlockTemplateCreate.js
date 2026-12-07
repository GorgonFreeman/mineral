// https://dev.tapcart.com/reference/post_client-blocktemplates

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { tapcartClient } = require('../tapcart/tapcart.utils');

const blockTemplatePayloadValidator = (blockTemplatePayload) => {
  return valueProvided(blockTemplatePayload?.label)
    || valueProvided(blockTemplatePayload?.code);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['blockTemplatePayload', blockTemplatePayloadValidator],
]);

const tapcartBlockTemplateCreate = async (
  credsPayload,
  blockTemplatePayload,
  {
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    blockTemplatePayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/client/blockTemplates',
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
  tapcartBlockTemplateCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartBlockTemplateCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "blockTemplatePayload": {
      "owner": { "type": "app", "id": "abc123" },
      "label": "Countdown Banner",
      "code": "..."
    }
  }'
*/

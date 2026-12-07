// https://docs.shoplift.ai/api-reference/public-api/create-personalization

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const personalizationPayloadValidator = (personalizationPayload) => {
  return valueProvided(personalizationPayload)
    && typeof personalizationPayload === 'object'
    && valueProvided(personalizationPayload?.title)
    && valueProvided(personalizationPayload?.type)
    && valueProvided(personalizationPayload?.control)
    && valueProvided(personalizationPayload?.variant);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['personalizationPayload', personalizationPayloadValidator],
]);

const shopliftPersonalizationCreate = async (
  credsPayload,
  personalizationPayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    personalizationPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/personalizations',
      body: personalizationPayload,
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
  shopliftPersonalizationCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftPersonalizationCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "personalizationPayload": {
      "title": "Returning visitors PDP",
      "type": "template",
      "control": { "type": "template", "suffix": "product" },
      "variant": { "type": "template", "source": "product.variant" }
    }
  }'
*/

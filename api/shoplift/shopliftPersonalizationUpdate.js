// https://docs.shoplift.ai/api-reference/public-api/update-personalization

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const personalizationPayloadValidator = (personalizationPayload) => {
  return valueProvided(personalizationPayload)
    && typeof personalizationPayload === 'object';
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['personalizationId'],
  ['personalizationPayload', personalizationPayloadValidator],
]);

const shopliftPersonalizationUpdate = async (
  credsPayload,
  personalizationId,
  personalizationPayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    personalizationId,
    personalizationPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'patch',
      url: `/personalizations/${ personalizationId }`,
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
  shopliftPersonalizationUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftPersonalizationUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "personalizationId": "123e4567-e89b-12d3-a456-426614174000",
    "personalizationPayload": {
      "title": "Updated title"
    }
  }'
*/

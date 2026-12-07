// https://docs.shoplift.ai/api-reference/public-api/update-custom-audience

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const customAudiencePayloadValidator = (customAudiencePayload) => {
  return valueProvided(customAudiencePayload)
    && typeof customAudiencePayload === 'object';
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['customAudienceId'],
  ['customAudiencePayload', customAudiencePayloadValidator],
]);

const shopliftCustomAudienceUpdate = async (
  credsPayload,
  customAudienceId,
  customAudiencePayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    customAudienceId,
    customAudiencePayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'patch',
      url: `/custom-audiences/${ customAudienceId }`,
      body: customAudiencePayload,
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
  shopliftCustomAudienceUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCustomAudienceUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "customAudienceId": "123e4567-e89b-12d3-a456-426614174000",
    "customAudiencePayload": {
      "name": "AU paid social refreshed"
    }
  }'
*/

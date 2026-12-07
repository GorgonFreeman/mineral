// https://docs.shoplift.ai/api-reference/public-api/create-custom-audience

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const customAudiencePayloadValidator = (customAudiencePayload) => {
  return valueProvided(customAudiencePayload)
    && typeof customAudiencePayload === 'object'
    && valueProvided(customAudiencePayload?.name)
    && Array.isArray(customAudiencePayload?.rules);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['customAudiencePayload', customAudiencePayloadValidator],
]);

const shopliftCustomAudienceCreate = async (
  credsPayload,
  customAudiencePayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    customAudiencePayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/custom-audiences',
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
  shopliftCustomAudienceCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCustomAudienceCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "customAudiencePayload": {
      "name": "AU paid social",
      "rules": [
        {
          "dimension": "country",
          "operator": "is",
          "values": ["AU"]
        }
      ]
    }
  }'
*/

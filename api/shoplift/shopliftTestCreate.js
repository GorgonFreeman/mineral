// https://docs.shoplift.ai/api-reference/public-api/create-test

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const testPayloadValidator = (testPayload) => {
  return valueProvided(testPayload)
    && typeof testPayload === 'object'
    && valueProvided(testPayload?.title)
    && valueProvided(testPayload?.type)
    && valueProvided(testPayload?.control)
    && valueProvided(testPayload?.variant);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['testPayload', testPayloadValidator],
]);

const shopliftTestCreate = async (
  credsPayload,
  testPayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    testPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: '/tests',
      body: testPayload,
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
  shopliftTestCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTestCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "testPayload": {
      "title": "Homepage hero",
      "type": "template",
      "control": { "type": "template", "suffix": "product" },
      "variant": { "type": "template", "source": "product.variant" },
      "goal": null,
      "device": null,
      "visitorOption": null,
      "controlTraffic": null,
      "hypothesisDescription": null,
      "defaultAudiences": null,
      "customAudienceIds": null,
      "automaticallyStartAt": null,
      "automaticallyEndAt": null
    }
  }'
*/

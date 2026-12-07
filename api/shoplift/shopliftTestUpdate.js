// https://docs.shoplift.ai/api-reference/public-api/update-test

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const testPayloadValidator = (testPayload) => {
  return valueProvided(testPayload)
    && typeof testPayload === 'object';
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['testId'],
  ['testPayload', testPayloadValidator],
]);

const shopliftTestUpdate = async (
  credsPayload,
  testId,
  testPayload,
  {
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    testId,
    testPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'patch',
      url: `/tests/${ testId }`,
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
  shopliftTestUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTestUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "testId": "123e4567-e89b-12d3-a456-426614174000",
    "testPayload": {}
  }'
*/

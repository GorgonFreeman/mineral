// https://docs.shoplift.ai/api-reference/public-api/get-test-results

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['testId'],
]);

const shopliftTestResultsGetSingle = async (
  credsPayload,
  testId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/tests/${ testId }/results`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftTestResultsGet = async (
  credsPayload,
  testId,
  {
    queueRunOptions,
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    testId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    testId,
    shopliftTestResultsGetSingle,
    (testIdItem) => ({
      args: [credsPayload, testIdItem, { fetchClient }],
    }),
    {
      ...(queueRunOptions ? { queueRunOptions } : {}),
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopliftTestResultsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTestResultsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "testId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/

// https://docs.shoplift.ai/api-reference/public-api/delete-test

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['testId'],
]);

const shopliftTestDeleteSingle = async (
  credsPayload,
  testId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'delete',
      url: `/tests/${ testId }`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftTestDelete = async (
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
    shopliftTestDeleteSingle,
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
  shopliftTestDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTestDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "testId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/

// https://docs.shoplift.ai/api-reference/public-api/resume-test

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['testId'],
]);

const shopliftTestResumeSingle = async (
  credsPayload,
  testId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: `/tests/${ testId }/resume`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftTestResume = async (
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
    shopliftTestResumeSingle,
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
  shopliftTestResume,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTestResume" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "testId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/

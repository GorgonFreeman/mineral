// https://docs.shoplift.ai/api-reference/public-api/delete-tag

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['tagId'],
]);

const shopliftTagDeleteSingle = async (
  credsPayload,
  tagId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'delete',
      url: `/tags/${ tagId }`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftTagDelete = async (
  credsPayload,
  tagId,
  {
    queueRunOptions,
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    tagId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    tagId,
    shopliftTagDeleteSingle,
    (tagIdItem) => ({
      args: [credsPayload, tagIdItem, { fetchClient }],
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
  shopliftTagDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftTagDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "tagId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/

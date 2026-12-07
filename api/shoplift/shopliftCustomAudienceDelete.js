// https://docs.shoplift.ai/api-reference/public-api/delete-custom-audience

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['customAudienceId'],
]);

const shopliftCustomAudienceDeleteSingle = async (
  credsPayload,
  customAudienceId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'delete',
      url: `/custom-audiences/${ customAudienceId }`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftCustomAudienceDelete = async (
  credsPayload,
  customAudienceId,
  {
    queueRunOptions,
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    customAudienceId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    customAudienceId,
    shopliftCustomAudienceDeleteSingle,
    (customAudienceIdItem) => ({
      args: [credsPayload, customAudienceIdItem, { fetchClient }],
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
  shopliftCustomAudienceDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftCustomAudienceDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "customAudienceId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/

// https://docs.shoplift.ai/api-reference/public-api/delete-personalization

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['personalizationId'],
]);

const shopliftPersonalizationDeleteSingle = async (
  credsPayload,
  personalizationId,
  {
    fetchClient = shopliftClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'delete',
      url: `/personalizations/${ personalizationId }`,
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftPersonalizationDelete = async (
  credsPayload,
  personalizationId,
  {
    queueRunOptions,
    fetchClient = shopliftClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    personalizationId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    personalizationId,
    shopliftPersonalizationDeleteSingle,
    (personalizationIdItem) => ({
      args: [credsPayload, personalizationIdItem, { fetchClient }],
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
  shopliftPersonalizationDelete,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftPersonalizationDelete" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "personalizationId": "123e4567-e89b-12d3-a456-426614174000"
  }'
*/

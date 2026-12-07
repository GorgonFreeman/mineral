// https://dev.tapcart.com/reference/get_client-appid-components-componentkey

const { ArgsWarden, actionSingleOrMultiple } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['componentKey'],
]);

const tapcartComponentGetSingle = async (
  credsPayload,
  componentKey,
  {
    appId,
    fetchClient = tapcartClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/client/${ appId }/components/${ componentKey }`,
    },
    context: {
      credsPayload,
      appId,
    },
  });
};

const tapcartComponentGet = async (
  credsPayload,
  componentKey,
  {
    appId,
    queueRunOptions,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    componentKey,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const appIdResponse = await resolveAppIdFromCreds({ appId, credsPayload });
  if (!appIdResponse.ok) {
    return appIdResponse;
  }
  ({ data: appId } = appIdResponse);

  return actionSingleOrMultiple(
    componentKey,
    tapcartComponentGetSingle,
    (componentKeyItem) => ({
      args: [credsPayload, componentKeyItem, { appId, fetchClient }],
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
  tapcartComponentGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartComponentGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "componentKey": "ProductCard"
  }'
*/

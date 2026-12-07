// https://dev.tapcart.com/reference/get_client-appid-components-componentkey-versions

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['componentKey'],
]);

const tapcartComponentVersionsGet = async (
  credsPayload,
  componentKey,
  {
    appId,
    owner,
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

  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/client/${ appId }/components/${ componentKey }/versions`,
      params: {
        ...valueProvided(owner) && {
          owner: typeof owner === 'string' ? owner : JSON.stringify(owner),
        },
      },
    },
    context: {
      credsPayload,
      appId,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  tapcartComponentVersionsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartComponentVersionsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "componentKey": "ProductCard"
  }'
*/

// https://dev.tapcart.com/reference/get_client-appid-components

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const tapcartComponentsGet = async (
  credsPayload,
  {
    appId,
    includeTapcartComponents,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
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
      url: `/client/${ appId }/components`,
      params: {
        ...valueProvided(includeTapcartComponents) && { includeTapcartComponents },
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
  tapcartComponentsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartComponentsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "options": {
      "includeTapcartComponents": true
    }
  }'
*/

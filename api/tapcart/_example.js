// https://dev.tapcart.com/reference/api-setup-and-auth

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['arg'],
]);

const FUNC = async (
  credsPayload,
  arg,
  {
    appId,
    fetchClient = tapcartClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    arg,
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
      url: `/client/${ appId }/things/${ arg }`,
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
  FUNC,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/FUNC" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "arg": "1234"
  }'
*/

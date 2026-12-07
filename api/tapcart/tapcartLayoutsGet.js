// https://dev.tapcart.com/reference/get_client-appid-layouts

const { ArgsWarden, valueProvided } = require('../utils');
const { credsValidator } = require('../validators');
const {
  tapcartClient,
  resolveAppIdFromCreds,
} = require('../tapcart/tapcart.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const tapcartLayoutsGet = async (
  credsPayload,
  {
    appId,
    type,
    limit,
    sort,
    readonly,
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
      url: `/client/${ appId }/layouts`,
      params: {
        ...valueProvided(type) && { type },
        ...valueProvided(limit) && { limit },
        ...valueProvided(sort) && { sort },
        ...valueProvided(readonly) && { readonly },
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
  tapcartLayoutsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/tapcartLayoutsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "tapcart" },
    "options": {
      "sort": "desc"
    }
  }'
*/

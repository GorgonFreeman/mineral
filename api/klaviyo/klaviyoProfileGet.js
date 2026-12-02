// https://developers.klaviyo.com/en/reference/get_profile

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { klaviyoClient } = require('../klaviyo/klaviyo.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['profileId'],
]);

const klaviyoProfileGet = async (
  credsPayload,
  profileId,
  {
    apiVersion,
    fieldsProfile,
    include,
    fetchClient = klaviyoClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    profileId,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/profiles/${ profileId }`,
      params: {
        ...(fieldsProfile && { 'fields[profile]': fieldsProfile }),
        ...(include && { include }),
      },
    },
    context: {
      credsPayload,
      apiVersion,
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  klaviyoProfileGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/klaviyoProfileGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "klaviyo" },
    "profileId": "01HXXX"
  }'
*/
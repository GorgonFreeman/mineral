// https://developers.klaviyo.com/en/reference/get_profiles

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { klaviyoGet, klaviyoGetter } = require('../klaviyo/klaviyoGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const klaviyoProfilesGet = async (
  returnGetter,

  credsPayload,
  {
    apiVersion,
    filter,
    sort,
    fieldsProfile,
    include,
    pageSize,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const params = {
    ...(filter && { filter }),
    ...(sort && { sort }),
    ...(fieldsProfile && { 'fields[profile]': fieldsProfile }),
    ...(include && { include }),
  };

  const getterArgs = [
    credsPayload,
    '/profiles',
    {
      params,
      pageSize,
      apiVersion,
      ...getterOptions,
    },
  ];

  return returnGetter
    ? klaviyoGetter(...getterArgs)
    : klaviyoGet(...getterArgs);
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  klaviyoProfilesGet: (...args) => klaviyoProfilesGet(false, ...args),
  klaviyoProfilesGetter: (...args) => klaviyoProfilesGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/klaviyoProfilesGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "klaviyo" },
    "options": {
      "filter": "equals(email,\"john@whitefoxboutique.com\")"
    }
  }'
*/
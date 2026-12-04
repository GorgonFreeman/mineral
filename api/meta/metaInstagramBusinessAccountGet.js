// https://developers.facebook.com/docs/instagram-api/reference/ig-user

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const {
  metaClient,
  instagramBusinessAccountIdFromPayload,
} = require('../meta/meta.utils');
const { DEFAULT_BUSINESS_ACCOUNT_FIELDS } = require('../meta/meta.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const metaInstagramBusinessAccountGet = async (
  credsPayload,
  {
    instagramBusinessAccountId,
    fields = DEFAULT_BUSINESS_ACCOUNT_FIELDS,
    apiVersion,
    fetchClient = metaClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const igUserId = await instagramBusinessAccountIdFromPayload(
    credsPayload,
    instagramBusinessAccountId,
  );
  if (!igUserId) {
    return {
      ok: false,
      error: {
        code: 'MISSING_INSTAGRAM_BUSINESS_ACCOUNT_ID',
        message: 'Provide instagramBusinessAccountId in options or INSTAGRAM_BUSINESS_ACCOUNT_ID in creds',
      },
    };
  }

  const response = await fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url: `/${ igUserId }`,
      params: {
        fields,
      },
    },
    context: {
      credsPayload,
      apiVersion,
    },
  });

  if (!response?.ok) {
    return response;
  }

  return {
    ok: true,
    data: response.data,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  metaInstagramBusinessAccountGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/metaInstagramBusinessAccountGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "meta" }
  }'
*/
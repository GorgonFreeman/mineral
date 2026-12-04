// https://developers.facebook.com/docs/instagram-api/reference/ig-user/media

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { metaGet, metaGetter } = require('../meta/metaGet');
const { instagramBusinessAccountIdFromPayload } = require('../meta/meta.utils');
const {
  DEFAULT_MEDIA_FIELDS,
  MAX_MEDIA_PER_PAGE,
} = require('../meta/meta.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const metaInstagramMediaGet = async (
  returnGetter,

  credsPayload,
  {
    instagramBusinessAccountId,
    fields = DEFAULT_MEDIA_FIELDS,
    limit = MAX_MEDIA_PER_PAGE,
    apiVersion,
    ...getterOptions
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

  const getterArgs = [
    credsPayload,
    `/${ igUserId }/media`,
    {
      params: {
        fields,
        limit: Math.min(limit, MAX_MEDIA_PER_PAGE),
      },
      apiVersion,
      ...getterOptions,
    },
  ];

  return returnGetter
    ? metaGetter(...getterArgs)
    : metaGet(...getterArgs);
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  metaInstagramMediaGet: (...args) => metaInstagramMediaGet(false, ...args),
  metaInstagramMediaGetter: (...args) => metaInstagramMediaGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/metaInstagramMediaGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "meta" },
    "options": { "limit": 25 }
  }'
*/
const {
  GRAPH_API_ORIGIN,
  DEFAULT_API_VERSION,
} = require('../meta/meta.constants');
const { resolveCreds } = require('../pipelineSteps');
const {
  appendUrlToBase,
  credsFromPayload,
  FetchClient,
  fetchClientCommonSteps,
} = require('../utils');

const resolveMetaApiVersion = ({
  creds,
  apiVersion,
}) => {
  return apiVersion || creds?.API_VERSION || DEFAULT_API_VERSION;
};

const graphBaseUrlForVersion = (apiVersion) => {
  return appendUrlToBase(GRAPH_API_ORIGIN, apiVersion);
};

const instagramBusinessAccountIdFromPayload = async (
  credsPayload,
  instagramBusinessAccountId,
) => {
  if (instagramBusinessAccountId) {
    return instagramBusinessAccountId;
  }

  const creds = await credsFromPayload(credsPayload);
  return creds?.INSTAGRAM_BUSINESS_ACCOUNT_ID ?? null;
};

const useGraphUrlAndAuth = async (state) => {
  const { requestPayload, context } = state;
  const { creds, apiVersion } = context;
  const { ACCESS_TOKEN } = creds ?? {};

  if (!ACCESS_TOKEN) {
    return {
      breakChain: true,
      response: {
        ok: false,
        error: {
          code: 'MISSING_META_CREDS',
          message: 'meta creds require ACCESS_TOKEN (Graph API user/page token)',
        },
      },
    };
  }

  const version = resolveMetaApiVersion({ creds, apiVersion });
  const baseUrl = graphBaseUrlForVersion(version);

  const params = {
    access_token: ACCESS_TOKEN,
    ...(requestPayload.params || {}),
  };

  return {
    requestPayload: {
      ...requestPayload,
      method: requestPayload.method || 'get',
      url: appendUrlToBase(baseUrl, requestPayload.url),
      params,
      headers: {
        Accept: 'application/json',
        ...requestPayload.headers,
      },
    },
  };
};

const metaClient = new FetchClient({
  pipeline: [
    resolveCreds,
    useGraphUrlAndAuth,
    'fetch',
    fetchClientCommonSteps.exitEarlyOnNotOk,
  ],
});

module.exports = {
  metaClient,
  resolveMetaApiVersion,
  instagramBusinessAccountIdFromPayload,
  graphBaseUrlForVersion,
};
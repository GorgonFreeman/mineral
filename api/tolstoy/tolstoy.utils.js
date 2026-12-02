const { API_BASE_URL } = require('../tolstoy/tolstoy.constants');
const { resolveCreds } = require('../pipelineSteps');
const {
  appendUrlToBase,
  FetchClient,
  fetchClientCommonSteps,
} = require('../utils');

const useUrlBearerAndBody = async (state) => {
  const { requestPayload, context } = state;
  const { creds } = context;
  const {
    ACCESS_TOKEN,
    APP_KEY,
  } = creds ?? {};

  if (!ACCESS_TOKEN) {
    return {
      breakChain: true,
      response: {
        ok: false,
        error: {
          code: 'MISSING_TOLSTOY_CREDS',
          message: 'tolstoy creds require ACCESS_TOKEN (Bearer workspace token from Tolstoy API settings or auth login)',
        },
      },
    };
  }

  const body = requestPayload.body ?? {};
  const mergedBody = {
    ...body,
    ...(APP_KEY && body.appKey == null && { appKey: APP_KEY }),
  };

  return {
    requestPayload: {
      ...requestPayload,
      method: requestPayload.method || 'post',
      url: appendUrlToBase(API_BASE_URL, requestPayload.url),
      body: mergedBody,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${ ACCESS_TOKEN }`,
        ...requestPayload.headers,
      },
    },
  };
};

const tolstoyClient = new FetchClient({
  pipeline: [
    resolveCreds,
    useUrlBearerAndBody,
    'fetch',
    fetchClientCommonSteps.exitEarlyOnNotOk,
  ],
});

module.exports = {
  tolstoyClient,
};
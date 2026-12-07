const {
  BASE_URL,
  DEFAULT_PARTNER_NAME,
} = require('../tapcart/tapcart.constants');
const { resolveCreds, useBaseUrl } = require('../pipelineSteps');
const {
  FetchClient,
  fetchClientCommonSteps,
  resolveFromCreds,
  valueProvided,
} = require('../utils');

const resolveAppIdFromCreds = async ({
  appId,
  credsPayload,
  creds,
}) => {
  if (valueProvided(appId)) {
    return { ok: true, data: appId };
  }
  return resolveFromCreds('APP_ID')({ credsPayload, creds });
};

const useAuthHeaders = async (state) => {
  const { requestPayload, context } = state;
  const { creds } = context;
  const {
    API_KEY,
    ACCESS_TOKEN,
    APP_ID,
    PARTNER_NAME = DEFAULT_PARTNER_NAME,
  } = creds ?? {};

  if (!ACCESS_TOKEN && !API_KEY) {
    return {
      breakChain: true,
      response: {
        ok: false,
        error: {
          code: 'MISSING_TAPCART_CREDS',
          message: 'tapcart creds require ACCESS_TOKEN and/or API_KEY',
        },
      },
    };
  }

  const appId = context.appId || APP_ID;
  const partnerName = context.partnerName || PARTNER_NAME;

  return {
    requestPayload: {
      ...requestPayload,
      headers: {
        ...ACCESS_TOKEN && { Authorization: `Bearer ${ ACCESS_TOKEN }` },
        ...API_KEY && { 'api-key': API_KEY },
        ...valueProvided(appId) && { 'app-id': appId },
        ...valueProvided(partnerName) && { 'partner-name': partnerName },
        ...requestPayload.headers,
      },
    },
  };
};

const tapcartClient = new FetchClient({
  pipeline: [
    resolveCreds,
    useBaseUrl(BASE_URL),
    useAuthHeaders,
    'fetch',
    fetchClientCommonSteps.exitEarlyOnNotOk,
    fetchClientCommonSteps.digToPath,
  ],
});

module.exports = {
  tapcartClient,
  resolveAppIdFromCreds,
};

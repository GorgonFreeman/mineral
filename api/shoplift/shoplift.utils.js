const { API_BASE_URL } = require('../shoplift/shoplift.constants');
const { resolveCreds, useBaseUrl } = require('../pipelineSteps');
const {
  FetchClient,
  fetchClientCommonSteps,
} = require('../utils');

const useAuthHeaders = async (state) => {
  const { requestPayload, context } = state;
  const { creds } = context;
  const { API_KEY } = creds ?? {};

  if (!API_KEY) {
    return {
      breakChain: true,
      response: {
        ok: false,
        error: {
          code: 'MISSING_SHOPLIFT_CREDS',
          message: 'shoplift creds require API_KEY (Bearer sl_live_ key from Shoplift admin API Keys)',
        },
      },
    };
  }

  return {
    requestPayload: {
      ...requestPayload,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${ API_KEY }`,
        ...requestPayload.headers,
      },
    },
  };
};

const shopliftClient = new FetchClient({
  pipeline: [
    resolveCreds,
    useBaseUrl(API_BASE_URL),
    useAuthHeaders,
    'fetch',
    fetchClientCommonSteps.exitEarlyOnNotOk,
  ],
});

module.exports = {
  shopliftClient,
};

const { resolveCreds, useBaseUrl } = require('../pipelineSteps');
const {
  FetchClient,
  fetchClientCommonSteps,
  valueProvided,
} = require('../utils');

const useStylearcadeBaseUrl = async (state) => {
  const { creds } = state.context;
  return useBaseUrl(creds.BASE_URL)(state);
};

const useAuthHeaders = async (state) => {
  const { requestPayload, context } = state;
  const { creds } = context;
  const { API_KEY } = creds;

  return {
    requestPayload: {
      ...requestPayload,
      headers: {
        'Api-Key': API_KEY,
        ...requestPayload.headers,
      },
    },
  };
};

const stylearcadeClient = new FetchClient({
  pipeline: [
    resolveCreds,
    useStylearcadeBaseUrl,
    useAuthHeaders,
    'fetch',
    fetchClientCommonSteps.exitEarlyOnNotOk,
  ],
});

// Filter out deleted/empty drop envelopes (`isDeleted` with `data: null`)
const stylearcadeRecordsDigester = (items) => {
  if (!Array.isArray(items)) {
    return [];
  }
  return items.filter(item => Object.hasOwn(item, 'data') && valueProvided(item.data));
};

module.exports = {
  stylearcadeClient,
  stylearcadeRecordsDigester,
};

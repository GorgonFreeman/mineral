const {
  API_BASE_URL,
  DEFAULT_API_VERSION,
} = require('../klaviyo/klaviyo.constants');
const { resolveCreds } = require('../pipelineSteps');
const {
  appendUrlToBase,
  FetchClient,
  fetchClientCommonSteps,
} = require('../utils');

const klaviyoCursorFromNextLink = (nextUrl) => {
  if (!nextUrl || typeof nextUrl !== 'string') {
    return null;
  }

  try {
    const parsed = new URL(nextUrl);
    return parsed.searchParams.get('page[cursor]');
  } catch {
    return null;
  }
};

const mapKlaviyoResourceArray = (body) => {
  const resources = body?.data;
  if (!Array.isArray(resources)) {
    return [];
  }

  return resources.map((item) => ({
    id: item.id,
    type: item.type,
    ...item.attributes,
  }));
};

const resolveKlaviyoApiVersion = ({
  creds,
  apiVersion,
}) => {
  return apiVersion || creds?.API_VERSION || DEFAULT_API_VERSION;
};

const useUrlAndAuthHeaders = async (state) => {
  const { requestPayload, context } = state;
  const { creds, apiVersion } = context;
  const { API_KEY } = creds ?? {};

  if (!API_KEY) {
    return {
      breakChain: true,
      response: {
        ok: false,
        error: {
          code: 'MISSING_KLAVIYO_CREDS',
          message: 'klaviyo creds require API_KEY (private Klaviyo API key)',
        },
      },
    };
  }

  const revision = resolveKlaviyoApiVersion({ creds, apiVersion });

  return {
    requestPayload: {
      ...requestPayload,
      method: requestPayload.method || 'get',
      url: appendUrlToBase(API_BASE_URL, requestPayload.url),
      headers: {
        Accept: 'application/vnd.api+json',
        Authorization: `Klaviyo-API-Key ${ API_KEY }`,
        revision,
        ...requestPayload.headers,
      },
    },
  };
};

const klaviyoClient = new FetchClient({
  pipeline: [
    resolveCreds,
    useUrlAndAuthHeaders,
    'fetch',
    fetchClientCommonSteps.exitEarlyOnNotOk,
  ],
});

module.exports = {
  klaviyoClient,
  klaviyoCursorFromNextLink,
  mapKlaviyoResourceArray,
  resolveKlaviyoApiVersion,
};
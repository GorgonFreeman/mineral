const {
  DEFAULT_BASE_URL,
  DEFAULT_USER_AGENT,
} = require('../gitlab/gitlab.constants');
const { resolveCreds } = require('../pipelineSteps');
const {
  FetchClient,
  appendUrlToBase,
  fetchClientCommonSteps,
} = require('../utils');

const useGitlabUrl = async (state) => {
  const { requestPayload, context } = state;
  const { creds } = context;
  const baseUrl = creds?.BASE_URL ?? DEFAULT_BASE_URL;

  return {
    requestPayload: {
      ...requestPayload,
      url: appendUrlToBase(baseUrl, requestPayload.url),
    },
  };
};

const useAuthHeaders = async (state) => {
  const { requestPayload, context } = state;
  const { creds } = context;
  const {
    ACCESS_TOKEN,
    API_TOKEN,
    USER_AGENT,
  } = creds ?? {};
  const token = ACCESS_TOKEN ?? API_TOKEN;
  const userAgent = USER_AGENT ?? DEFAULT_USER_AGENT;

  return {
    requestPayload: {
      ...requestPayload,
      headers: {
        'PRIVATE-TOKEN': token,
        'User-Agent': userAgent,
        ...requestPayload.headers,
      },
    },
  };
};

const gitlabClient = new FetchClient({
  pipeline: [
    resolveCreds,
    useGitlabUrl,
    useAuthHeaders,
    'fetch',
    fetchClientCommonSteps.exitEarlyOnNotOk,
  ],
});

module.exports = {
  gitlabClient,
};
// https://docs.github.com/en/rest/search/search#search-code

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { githubClient } = require('../github/github.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['query'],
]);

const githubCodeSearch = async (
  credsPayload,
  query,
  {
    sort,
    order,
    perPage,
    page,
    apiVersion,
    inspect = false,
    fetchClient = githubClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    query,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      url: '/search/code',
      params: {
        q: query,
        ...sort && { sort },
        ...order && { order },
        ...perPage != null && { per_page: String(perPage) },
        ...page != null && { page: String(page) },
      },
    },
    context: {
      credsPayload,
      apiVersion,
    },
    inspect,
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  githubCodeSearch,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/githubCodeSearch" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "github" },
    "query": "repo:GorgonFreeman/latveria-doomcare doomCareAssignBenefits"
  }'
*/

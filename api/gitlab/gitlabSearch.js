// https://docs.gitlab.com/ee/api/search.html

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { gitlabClient } = require('../gitlab/gitlab.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['search'],
]);

const gitlabSearch = async (
  credsPayload,
  search,
  {
    scope = 'blobs',
    projectId,
    groupId,
    perPage,
    page,
    inspect = false,
    fetchClient = gitlabClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    search,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      url: '/search',
      params: {
        scope,
        search,
        ...projectId != null && { project_id: String(projectId) },
        ...groupId != null && { group_id: String(groupId) },
        ...perPage != null && { per_page: String(perPage) },
        ...page != null && { page: String(page) },
      },
    },
    context: {
      credsPayload,
    },
    inspect,
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  gitlabSearch,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/gitlabSearch" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "gitlab" },
    "search": "doomCareAssignBenefits",
    "options": { "scope": "blobs" }
  }'
*/

// https://docs.gitlab.com/ee/api/projects.html#list-all-projects
// TODO: Add pagination — gitlabGet + gitlabProjectsGetter (export bind style like linearProjectsGet).

const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { gitlabClient } = require('../gitlab/gitlab.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const gitlabProjectsGet = async (
  credsPayload,
  {
    search,
    membership,
    owned,
    perPage,
    page,
    inspect = false,
    fetchClient = gitlabClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      url: '/projects',
      params: {
        ...search && { search },
        ...membership != null && { membership: String(membership) },
        ...owned != null && { owned: String(owned) },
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
  gitlabProjectsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/gitlabProjectsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "gitlab" },
    "options": { "search": "lateveria-doomcare", "membership": true }
  }'
*/

// https://developers.google.com/workspace/admin/directory/reference/rest/v1/users/list

const { ArgsWarden, Getter } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleAdminDirectory, googleApiCall } = require('../google/google.utils');
const { ADMIN_DIRECTORY_MAX_PER_PAGE } = require('../google/google.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
]);

const googleworkspaceUsersPacket = async (
  credsPayload,
  subject,
  {
    domain,
    customer = 'my_customer',
    query,
    orderBy,
    sortOrder,
    showDeleted,
    projection,
    pageSize = ADMIN_DIRECTORY_MAX_PER_PAGE,
    pageToken,
  } = {},
) => {
  const { client, error } = await getGoogleAdminDirectory(credsPayload, { subject });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.users.list({
    ...domain ? { domain } : { customer },
    ...query && { query },
    ...orderBy && { orderBy },
    ...sortOrder && { sortOrder },
    ...showDeleted && { showDeleted: 'true' },
    ...projection && { projection },
    maxResults: Math.min(pageSize, ADMIN_DIRECTORY_MAX_PER_PAGE),
    ...pageToken && { pageToken },
  }));
};

const googleworkspaceUsersPaginator = async (currentParams, response) => {
  if (!response?.ok) {
    return [true];
  }

  const nextPageToken = response.data?.nextPageToken;
  if (!nextPageToken) {
    return [true];
  }

  const { args, options } = currentParams;

  return [false, {
    args,
    options: {
      ...options,
      pageToken: nextPageToken,
    },
  }];
};

const googleworkspaceUsersGet = async (
  returnGetter,

  credsPayload,
  subject,
  {
    domain,
    customer,
    query,
    orderBy,
    sortOrder,
    showDeleted,
    projection,
    pageSize = ADMIN_DIRECTORY_MAX_PER_PAGE,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const getter = new Getter(
    {
      args: [credsPayload, subject],
      options: {
        domain,
        customer,
        query,
        orderBy,
        sortOrder,
        showDeleted,
        projection,
        pageSize,
      },
    },
    {
      func: googleworkspaceUsersPacket,
      digester: (response) => {
        if (!response?.ok) {
          return [];
        }

        return response.data?.users ?? [];
      },
      paginator: googleworkspaceUsersPaginator,
      ...getterOptions,
    },
  );

  if (returnGetter) {
    return getter;
  }

  const data = await getter.run({ returnAll: true });

  return {
    ok: true,
    data,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceUsersGet: (...args) => googleworkspaceUsersGet(false, ...args),
  googleworkspaceUsersGetter: (...args) => googleworkspaceUsersGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceUsersGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "options": {
      "domain": "teamrocket.jp",
      "query": "isSuspended=false"
    }
  }'
*/

// https://docs.shoplift.ai/api-reference

const { ArgsWarden, Getter } = require('../utils');
const { credsValidator } = require('../validators');
const { shopliftClient } = require('../shoplift/shoplift.utils');
const {
  DEFAULT_PER_PAGE,
  MAX_PER_PAGE,
} = require('../shoplift/shoplift.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['url'],
  ['itemsKey'],
]);

const shopliftGetPacket = async (
  credsPayload,
  url,
  itemsKey,
  {
    params,
    perPage = DEFAULT_PER_PAGE,
    fetchClient = shopliftClient,
  } = {},
) => {
  const {
    page = 1,
    ...restParams
  } = params ?? {};

  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url,
      params: {
        page,
        perPage: Math.min(perPage, MAX_PER_PAGE),
        ...restParams,
      },
    },
    context: {
      credsPayload,
    },
  });
};

const shopliftGetPaginator = async (currentParams, response) => {
  const { args, options } = currentParams;

  if (!response?.ok) {
    return [true];
  }

  const pagination = response.data?.pagination;
  if (!pagination) {
    return [true];
  }

  const {
    page = 1,
    totalPages,
  } = pagination;

  if (!totalPages || page >= totalPages) {
    return [true];
  }

  const { params = {} } = options;

  return [false, {
    args,
    options: {
      ...options,
      params: {
        ...params,
        page: page + 1,
      },
    },
  }];
};

const shopliftGet = async (
  returnGetter,

  credsPayload,
  url,
  itemsKey,
  {
    params,
    perPage = DEFAULT_PER_PAGE,
    fetchClient = shopliftClient,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    url,
    itemsKey,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  let failedResponse = null;

  const getter = new Getter(
    {
      args: [credsPayload, url, itemsKey],
      options: {
        params,
        perPage,
        fetchClient,
      },
    },
    {
      func: shopliftGetPacket,
      digester: (response) => {
        if (!response?.ok) {
          failedResponse = response;
          return [];
        }

        const items = response.data?.[itemsKey];
        return Array.isArray(items) ? items : [];
      },
      paginator: shopliftGetPaginator,
      ...getterOptions,
    },
  );

  if (returnGetter) {
    return getter;
  }

  const data = await getter.run({ returnAll: true });

  if (failedResponse && !data.length) {
    return failedResponse;
  }

  return {
    ok: true,
    data,
    ...(failedResponse ? { warning: failedResponse } : {}),
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopliftGet: shopliftGet.bind(null, false),
  shopliftGetter: shopliftGet.bind(null, true),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopliftGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shoplift" },
    "url": "/tests",
    "itemsKey": "data",
    "options": {
      "params": { "status": "active" },
      "limit": 5
    }
  }'
*/

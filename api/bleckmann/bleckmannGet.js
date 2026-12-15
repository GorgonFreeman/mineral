// https://app.swaggerhub.com/apis-docs/Bleckmann/warehousing/1.6.2

const { credsValidator } = require('../validators');
const { ArgsWarden, Getter, ensureArray } = require('../utils');
const { MAX_PER_PAGE } = require('../bleckmann/bleckmann.constants');
const { bleckmannClient } = require('../bleckmann/bleckmann.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['url'],
]);

const bleckmannGetPacket = async (
  credsPayload,
  url,
  {
    params,
    skip = 0,
    perPage = MAX_PER_PAGE,
    fetchClient = bleckmannClient,
  } = {},
) => {

  return fetchClient.fetch({
    requestPayload: {
      url,
      params: {
        ...params,
        limit: perPage,
        skip,
      },
    },
    context: {
      credsPayload,
      resultPath: 'data',
    },
  });
};

// Bleckmann list endpoints page with skip/limit; stop on the first empty page
const bleckmannGetPaginator = async (currentParams, response) => {
  if (!response?.ok) {
    return [true];
  }

  const items = response.data;
  if (!Array.isArray(items) || items.length === 0) {
    return [true];
  }

  const { options = {} } = currentParams;
  const perPage = options.perPage ?? MAX_PER_PAGE;
  const skip = (options.skip ?? 0) + items.length;

  return [false, {
    args: currentParams.args,
    options: {
      ...options,
      skip,
      perPage,
    },
  }];
};

const bleckmannGet = async (
  returnGetter,

  credsPayload,
  url,
  {
    params,
    skip = 0,
    perPage = MAX_PER_PAGE,
    fetchClient = bleckmannClient,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    url,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  let failedResponse = null;

  const getter = new Getter(
    {
      args: [credsPayload, url],
      options: {
        params,
        skip,
        perPage,
        fetchClient,
      },
    },
    {
      func: bleckmannGetPacket,
      digester: (response) => {
        if (!response?.ok) {
          failedResponse = response;
          return [];
        }
        return ensureArray(response.data);
      },
      paginator: bleckmannGetPaginator,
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
  bleckmannGet: (...args) => bleckmannGet(false, ...args),
  bleckmannGetter: (...args) => bleckmannGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/bleckmannGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "bleckmann" },
    "url": "/warehousing/picktickets",
    "options": {
      "params": { "status": "ANY" },
      "perPage": 20,
      "limit": 20
    }
  }'
*/

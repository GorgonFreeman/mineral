// https://app.swaggerhub.com/apis-docs/Bleckmann/warehousing/1.5.2#/SKU/getSkus

const { credsValidator } = require('../validators');
const { ArgsWarden, Getter, ensureArray } = require('../utils');
const { MAX_PER_PAGE } = require('../bleckmann/bleckmann.constants');
const { bleckmannClient } = require('../bleckmann/bleckmann.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const bleckmannSkusGetPacket = async (
  credsPayload,
  {
    skip = 0,
    perPage = MAX_PER_PAGE,
    fetchClient = bleckmannClient,
  } = {},
) => {

  return fetchClient.fetch({
    requestPayload: {
      url: '/warehousing/skus',
      params: {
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

const bleckmannSkusGetPaginator = async (currentParams, response) => {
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

const bleckmannSkusGet = async (
  returnGetter,

  credsPayload,
  {
    skip = 0,
    perPage = MAX_PER_PAGE,
    fetchClient = bleckmannClient,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  let failedResponse = null;

  const getter = new Getter(
    {
      args: [credsPayload],
      options: {
        skip,
        perPage,
        fetchClient,
      },
    },
    {
      func: bleckmannSkusGetPacket,
      digester: (response) => {
        if (!response?.ok) {
          failedResponse = response;
          return [];
        }
        return ensureArray(response.data);
      },
      paginator: bleckmannSkusGetPaginator,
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
  bleckmannSkusGet: (...args) => bleckmannSkusGet(false, ...args),
  bleckmannSkusGetter: (...args) => bleckmannSkusGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/bleckmannSkusGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "bleckmann" },
    "options": { "perPage": 50, "limit": 50 }
  }'
*/

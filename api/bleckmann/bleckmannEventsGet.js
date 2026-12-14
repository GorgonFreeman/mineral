// https://app.swaggerhub.com/apis-docs/Bleckmann/warehousing/1.6.2#/EVENT/getEvents

const { credsValidator } = require('../validators');
const { ArgsWarden, Getter, ensureArray } = require('../utils');
const { MAX_PER_PAGE } = require('../bleckmann/bleckmann.constants');
const { bleckmannClient } = require('../bleckmann/bleckmann.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const bleckmannEventsGetPacket = async (
  credsPayload,
  {
    // Both required by the API; ISO 8601 date-times. createdTo is exclusive.
    createdFrom,
    createdTo,
    skip = 0,
    perPage = MAX_PER_PAGE,
    fetchClient = bleckmannClient,
  } = {},
) => {

  return fetchClient.fetch({
    requestPayload: {
      url: '/warehousing/events',
      params: {
        limit: perPage,
        skip,
        ...(createdFrom && { createdFrom }),
        ...(createdTo && { createdTo }),
      },
    },
    context: {
      credsPayload,
      resultPath: 'data',
    },
  });
};

const bleckmannEventsGetPaginator = async (currentParams, response) => {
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

const bleckmannEventsGet = async (
  returnGetter,

  credsPayload,
  {
    createdFrom,
    createdTo,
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
        createdFrom,
        createdTo,
        skip,
        perPage,
        fetchClient,
      },
    },
    {
      func: bleckmannEventsGetPacket,
      digester: (response) => {
        if (!response?.ok) {
          failedResponse = response;
          return [];
        }
        return ensureArray(response.data);
      },
      paginator: bleckmannEventsGetPaginator,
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
  bleckmannEventsGet: (...args) => bleckmannEventsGet(false, ...args),
  bleckmannEventsGetter: (...args) => bleckmannEventsGet(true, ...args),
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/bleckmannEventsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "bleckmann" },
    "options": {
      "createdFrom": "2026-12-14T00:00:00Z",
      "createdTo": "2026-12-15T00:00:00Z"
    }
  }'
*/

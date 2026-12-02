// https://developers.klaviyo.com/en/reference/api_overview

const { ArgsWarden, Getter } = require('../utils');
const { credsValidator } = require('../validators');
const {
  klaviyoClient,
  klaviyoCursorFromNextLink,
  mapKlaviyoResourceArray,
} = require('../klaviyo/klaviyo.utils');
const { MAX_PAGE_SIZE } = require('../klaviyo/klaviyo.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['url'],
]);

const klaviyoGetPacket = async (
  credsPayload,
  url,
  {
    params,
    pageSize = MAX_PAGE_SIZE,
    apiVersion,
    fetchClient = klaviyoClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url,
      params: {
        'page[size]': Math.min(pageSize, MAX_PAGE_SIZE),
        ...params,
      },
    },
    context: {
      credsPayload,
      apiVersion,
    },
  });
};

const klaviyoGetPaginator = async (currentParams, response) => {
  const { args, options } = currentParams;

  if (!response?.ok) {
    return [true];
  }

  const nextCursor = klaviyoCursorFromNextLink(response.data?.links?.next);
  if (!nextCursor) {
    return [true];
  }

  const { params = {} } = options;

  return [false, {
    args,
    options: {
      ...options,
      params: {
        ...params,
        'page[cursor]': nextCursor,
      },
    },
  }];
};

const klaviyoGet = async (
  returnGetter,

  credsPayload,
  url,
  {
    params,
    pageSize = MAX_PAGE_SIZE,
    apiVersion,
    fetchClient = klaviyoClient,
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

  const getter = new Getter(
    {
      args: [credsPayload, url],
      options: {
        params,
        pageSize,
        apiVersion,
        fetchClient,
      },
    },
    {
      func: klaviyoGetPacket,
      digester: (response) => {
        if (!response?.ok) {
          return [];
        }

        return mapKlaviyoResourceArray(response.data);
      },
      paginator: klaviyoGetPaginator,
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
  klaviyoGet: (...args) => klaviyoGet(false, ...args),
  klaviyoGetter: (...args) => klaviyoGet(true, ...args),
  funcApiConfig,
};
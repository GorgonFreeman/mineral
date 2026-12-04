// https://developers.facebook.com/docs/graph-api/reference

const { ArgsWarden, Getter } = require('../utils');
const { credsValidator } = require('../validators');
const { metaClient } = require('../meta/meta.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['url'],
]);

const metaGetPacket = async (
  credsPayload,
  url,
  {
    params,
    apiVersion,
    fetchClient = metaClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'get',
      url,
      params,
    },
    context: {
      credsPayload,
      apiVersion,
    },
  });
};

const metaGetPaginator = async (currentParams, response) => {
  const { args, options } = currentParams;

  if (!response?.ok) {
    return [true];
  }

  const after = response.data?.paging?.cursors?.after;
  if (!after) {
    return [true];
  }

  const { params = {} } = options;

  return [false, {
    args,
    options: {
      ...options,
      params: {
        ...params,
        after,
      },
    },
  }];
};

const metaGet = async (
  returnGetter,

  credsPayload,
  url,
  {
    params,
    apiVersion,
    fetchClient = metaClient,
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
        apiVersion,
        fetchClient,
      },
    },
    {
      func: metaGetPacket,
      digester: (response) => {
        if (!response?.ok) {
          return [];
        }

        return Array.isArray(response.data?.data) ? response.data.data : [];
      },
      paginator: metaGetPaginator,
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
  metaGet: (...args) => metaGet(false, ...args),
  metaGetter: (...args) => metaGet(true, ...args),
  funcApiConfig,
};
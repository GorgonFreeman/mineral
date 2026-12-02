// https://developers.gotolstoy.com/welcome

const { ArgsWarden, Getter } = require('../utils');
const { credsValidator } = require('../validators');
const { tolstoyClient } = require('../tolstoy/tolstoy.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['path'],
  ['itemsKey'],
]);

const digResults = (data, itemsKey) => {
  if (!data || typeof data !== 'object') {
    return [];
  }

  const items = data[itemsKey];
  return Array.isArray(items) ? items : [];
};

const tolstoyPostGetPacket = async (
  credsPayload,
  path,
  itemsKey,
  {
    body = {},
    fetchClient = tolstoyClient,
  } = {},
) => {
  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      url: path,
      body,
    },
    context: {
      credsPayload,
    },
  });
};

const tolstoyPostGetPaginator = (cursorField = 'nextCursor', itemsKey = 'products') => async (currentParams, response) => {
  const { args, options } = currentParams;

  if (!response?.ok) {
    return [true];
  }

  const nextCursor = response.data?.[cursorField];
  const hasMore = response.data?.hasMore;

  if (!nextCursor || hasMore === false) {
    return [true];
  }

  const { body = {} } = options;

  return [false, {
    args,
    options: {
      ...options,
      body: {
        ...body,
        cursor: nextCursor,
      },
    },
  }];
};

const tolstoyPostGet = async (
  returnGetter,

  credsPayload,
  path,
  itemsKey,
  {
    body = {},
    cursorField = 'nextCursor',
    fetchClient = tolstoyClient,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    path,
    itemsKey,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const getter = new Getter(
    {
      args: [credsPayload, path, itemsKey],
      options: {
        body,
        fetchClient,
      },
    },
    {
      func: tolstoyPostGetPacket,
      digester: (response) => {
        if (!response?.ok) {
          return [];
        }

        return digResults(response.data, itemsKey);
      },
      paginator: tolstoyPostGetPaginator(cursorField, itemsKey),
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
  tolstoyPostGet: (...args) => tolstoyPostGet(false, ...args),
  tolstoyPostGetter: (...args) => tolstoyPostGet(true, ...args),
  funcApiConfig,
};
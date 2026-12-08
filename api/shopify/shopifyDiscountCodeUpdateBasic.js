// https://shopify.dev/docs/api/admin-graphql/latest/mutations/discountCodeBasicUpdate
// https://shopify.dev/docs/api/admin-graphql/latest/input-objects/DiscountCodeBasicInput
// https://shopify.dev/docs/api/admin-graphql/latest/queries/codeDiscountNodeByCode

const { credsValidator } = require('../validators');
const {
  actionSingleOrMultiple,
  ArgsWarden,
  everyIfArray,
  gidToId,
  objHasAny,
  valueProvided,
} = require('../utils');
const { shopifyClient } = require('./shopify.utils');
const { shopifyCollectionGet } = require('./shopifyCollectionGet');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const discountCodeIdentifierValidator = (discountCodeIdentifier) => objHasAny(
  discountCodeIdentifier,
  ['discountCodeId', 'discountCodeName'],
);

const basicCodeDiscountValidator = (basicCodeDiscount) => valueProvided(basicCodeDiscount)
  && typeof basicCodeDiscount === 'object';

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['discountCodeIdentifier', (i) => everyIfArray(discountCodeIdentifierValidator, i)],
  ['basicCodeDiscount', basicCodeDiscountValidator],
]);

const defaultReturnAttrs = 'id';

const discountCodeIdFromIdentifier = async (
  credsPayload,
  discountCodeIdentifier,
  {
    apiVersion,
  } = {},
) => {

  const {
    discountCodeId,
    discountCodeName,
  } = discountCodeIdentifier;

  if (discountCodeId) {
    return {
      ok: true,
      data: discountCodeId,
    };
  }

  const lookupResponse = await shopifyClient.fetch({
    requestPayload: {
      method: 'post',
      body: {
        query: `
          query codeDiscountNodeByCode($code: String!) {
            codeDiscountNodeByCode(code: $code) {
              id
            }
          }
        `,
        variables: { code: discountCodeName },
      },
    },
    context: {
      credsPayload,
      apiVersion,
      resultPath: 'data.codeDiscountNodeByCode',
    },
  });

  if (!lookupResponse?.ok) {
    return lookupResponse;
  }

  const discountCodeNodeGid = lookupResponse?.data?.id;
  if (!discountCodeNodeGid) {
    return {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: `Discount code not found: ${ discountCodeName }`,
      },
    };
  }

  return {
    ok: true,
    data: gidToId(discountCodeNodeGid),
  };
};

const collectionGidFromIdentifier = async (
  credsPayload,
  collectionIdentifier,
  {
    apiVersion,
  } = {},
) => {

  if (typeof collectionIdentifier === 'string') {
    return {
      ok: true,
      data: collectionIdentifier,
    };
  }

  const {
    gid,
    id,
    handle,
  } = collectionIdentifier || {};

  if (gid) {
    return {
      ok: true,
      data: gid,
    };
  }

  if (id) {
    return {
      ok: true,
      data: `gid://shopify/Collection/${ id }`,
    };
  }

  if (handle) {
    const collectionResponse = await shopifyCollectionGet(
      credsPayload,
      { handle },
      {
        apiVersion,
        attrs: 'id',
      },
    );
    if (!collectionResponse?.ok) {
      return collectionResponse;
    }

    const collectionGid = collectionResponse?.data?.id;
    if (!collectionGid) {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: `Collection not found: ${ handle }`,
        },
      };
    }

    return {
      ok: true,
      data: collectionGid,
    };
  }

  return {
    ok: false,
    error: {
      code: 'INVALID_COLLECTION_IDENTIFIER',
      message: 'Collection identifier must include handle, id, or gid',
    },
  };
};

const resolveCollectionIdentifierList = async (
  credsPayload,
  collectionIdentifiers,
  {
    apiVersion,
  } = {},
) => {

  if (!Array.isArray(collectionIdentifiers)) {
    return {
      ok: true,
      data: collectionIdentifiers,
    };
  }

  const gids = [];
  for (const collectionIdentifier of collectionIdentifiers) {
    const gidResponse = await collectionGidFromIdentifier(
      credsPayload,
      collectionIdentifier,
      { apiVersion },
    );
    if (!gidResponse?.ok) {
      return gidResponse;
    }
    gids.push(gidResponse.data);
  }

  return {
    ok: true,
    data: gids,
  };
};

const resolveBasicCodeDiscountCollections = async (
  credsPayload,
  basicCodeDiscount,
  {
    apiVersion,
  } = {},
) => {

  const collections = basicCodeDiscount?.customerGets?.items?.collections;
  if (!collections) {
    return {
      ok: true,
      data: basicCodeDiscount,
    };
  }

  const resolvedCollections = { ...collections };

  if (collections.add !== undefined) {
    const addResponse = await resolveCollectionIdentifierList(
      credsPayload,
      collections.add,
      { apiVersion },
    );
    if (!addResponse?.ok) {
      return addResponse;
    }
    resolvedCollections.add = addResponse.data;
  }

  if (collections.remove !== undefined) {
    const removeResponse = await resolveCollectionIdentifierList(
      credsPayload,
      collections.remove,
      { apiVersion },
    );
    if (!removeResponse?.ok) {
      return removeResponse;
    }
    resolvedCollections.remove = removeResponse.data;
  }

  return {
    ok: true,
    data: {
      ...basicCodeDiscount,
      customerGets: {
        ...basicCodeDiscount.customerGets,
        items: {
          ...basicCodeDiscount.customerGets.items,
          collections: resolvedCollections,
        },
      },
    },
  };
};

const shopifyDiscountCodeUpdateBasicSingle = async (
  credsPayload,
  discountCodeIdentifier,
  basicCodeDiscount,
  {
    apiVersion,
    returnAttrs = defaultReturnAttrs,
  } = {},
) => {

  const idResponse = await discountCodeIdFromIdentifier(
    credsPayload,
    discountCodeIdentifier,
    { apiVersion },
  );
  if (!idResponse?.ok) {
    return idResponse;
  }

  const resolvedDiscountResponse = await resolveBasicCodeDiscountCollections(
    credsPayload,
    basicCodeDiscount,
    { apiVersion },
  );
  if (!resolvedDiscountResponse?.ok) {
    return resolvedDiscountResponse;
  }

  const { data: discountCodeId } = idResponse;
  const { data: resolvedBasicCodeDiscount } = resolvedDiscountResponse;

  return shopifyMutationDo(
    credsPayload,
    'discountCodeBasicUpdate',
    {
      mutationVariables: {
        id: {
          type: 'ID!',
          value: `gid://shopify/DiscountCodeNode/${ discountCodeId }`,
        },
        basicCodeDiscount: {
          type: 'DiscountCodeBasicInput!',
          value: resolvedBasicCodeDiscount,
        },
      },
      returnSchema: `codeDiscountNode { ${ returnAttrs } }`,
      apiVersion,
    },
  );
};

const shopifyDiscountCodeUpdateBasic = async (
  credsPayload,
  discountCodeIdentifier,
  basicCodeDiscount,
  {
    queueRunOptions,
    apiVersion,
    returnAttrs = defaultReturnAttrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    discountCodeIdentifier,
    basicCodeDiscount,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    discountCodeIdentifier,
    shopifyDiscountCodeUpdateBasicSingle,
    (discountCodeIdentifierItem) => ({
      args: [
        credsPayload,
        discountCodeIdentifierItem,
        basicCodeDiscount,
        { apiVersion, returnAttrs },
      ],
    }),
    {
      ...(queueRunOptions ? { queueRunOptions } : {}),
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyDiscountCodeUpdateBasic,
  discountCodeIdentifierValidator,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyDiscountCodeUpdateBasic" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "discountCodeIdentifier": { "discountCodeName": "ASH" },
    "basicCodeDiscount": {
      "customerGets": {
        "value": {
          "percentage": 0.3
        },
        "items": {
          "collections": {
            "add": [
              { "handle": "discountable-sale" },
              { "id": 12341234 },
              { "gid": "gid://shopify/Collection/12341234" }
            ],
            "remove": [
              { "handle": "discountable" }
            ]
          }
        }
      }
    }
  }'
*/

// https://shopify.dev/docs/api/admin-graphql/latest/queries/products

const { credsValidator } = require('../validators');
const { ArgsWarden, objHasAny, gidToId } = require('../utils');
const { shopifyCollectionGet } = require('./shopifyCollectionGet');
const { shopifyProductsGet } = require('./shopifyProductsGet');

const defaultAttrs = `
variants(first: 250) {
  edges {
    node {
      sku
    }
  }
}
`.trim();

const collectionIdentifierValidator = (collectionIdentifier) => {
  return objHasAny(collectionIdentifier, [
    'customId',
    'id',
    'handle',
  ]);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['collectionIdentifier', collectionIdentifierValidator],
]);

const skusFromProduct = (product) => {
  return (product?.variants || [])
    .map(variant => variant?.sku)
    .filter(Boolean);
};

const shopifyCollectionGetSkus = async (
  credsPayload,
  collectionIdentifier,
  {
    apiVersion,
    flatten = false,
    attrs = defaultAttrs,
    ...getterOptions
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    collectionIdentifier,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  let collectionId = collectionIdentifier?.id
    ? gidToId(collectionIdentifier.id)
    : null;

  if (!collectionId) {
    const collectionResponse = await shopifyCollectionGet(
      credsPayload,
      collectionIdentifier,
      {
        apiVersion,
        attrs: 'id',
      },
    );
    if (!collectionResponse.ok) {
      return collectionResponse;
    }

    if (!collectionResponse.data?.id) {
      return {
        ok: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Collection not found for the given identifier.',
          details: {
            collectionIdentifier,
          },
        },
      };
    }

    collectionId = gidToId(collectionResponse.data.id);
  }

  const productsResponse = await shopifyProductsGet(
    credsPayload,
    {
      apiVersion,
      attrs,
      queries: [
        `collection_id:${ collectionId }`,
      ],
      ...getterOptions,
    },
  );
  if (!productsResponse.ok) {
    return productsResponse;
  }

  const skusByProduct = (productsResponse.data || []).map(skusFromProduct);

  return {
    ok: true,
    data: flatten
      ? skusByProduct.flat()
      : skusByProduct,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyCollectionGetSkus,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyCollectionGetSkus" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "collectionIdentifier": { "id": "279980277832" }
  }'

curl -X POST "http://localhost:8000/shopifyCollectionGetSkus" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "collectionIdentifier": { "handle": "restocked" },
    "options": { "flatten": true }
  }'
*/

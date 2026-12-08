const { credsValidator } = require('../validators');
const { ArgsWarden, objHasAny } = require('../utils');
const { shopifyCollectionGetSkus } = require('./shopifyCollectionGetSkus');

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

const skuTrunkFromSkus = (skus) => {
  const list = (skus || []).filter(Boolean);
  if (!list.length) {
    return null;
  }

  let prefix = list[0];
  for (const sku of list.slice(1)) {
    while (prefix && !sku.startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
    }
  }

  return prefix.replace(/-+$/g, '') || null;
};

const shopifyCollectionGetSkuTrunks = async (
  credsPayload,
  collectionIdentifier,
  options = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    collectionIdentifier,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const skusResponse = await shopifyCollectionGetSkus(
    credsPayload,
    collectionIdentifier,
    {
      ...options,
      flatten: false,
    },
  );
  if (!skusResponse.ok) {
    return skusResponse;
  }

  return {
    ok: true,
    data: (skusResponse.data || []).map(skuTrunkFromSkus),
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyCollectionGetSkuTrunks,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyCollectionGetSkuTrunks" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "collectionIdentifier": { "id": "279980277832" }
  }'

curl -X POST "http://localhost:8000/shopifyCollectionGetSkuTrunks" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.au" },
    "collectionIdentifier": { "handle": "restocked" }
  }'
*/

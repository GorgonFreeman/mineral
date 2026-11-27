// https://shopify.dev/docs/api/admin-graphql/latest/objects/ShopPolicy

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyShopPoliciesGet } = require('./shopifyShopPoliciesGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['policyType'],
]);

const shopifyShopPolicyGet = async (
  credsPayload,
  policyType,
  {
    apiVersion,
    attrs,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    policyType,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const policiesResponse = await shopifyShopPoliciesGet(
    credsPayload,
    {
      apiVersion,
      attrs,
    },
  );

  if (!policiesResponse?.ok) {
    return policiesResponse;
  }

  const policy = (policiesResponse.data || []).find(
    (entry) => entry.type === policyType,
  );

  if (!policy) {
    return {
      ok: false,
      error: {
        message: `No shop policy found for type ${ policyType }`,
      },
    };
  }

  return {
    ok: true,
    data: policy,
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyShopPolicyGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyShopPolicyGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.staging" },
    "policyType": "REFUND_POLICY"
  }'
*/
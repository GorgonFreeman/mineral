// https://shopify.dev/docs/api/admin-graphql/latest/mutations/customerAddressCreate

const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { shopifyMutationDo } = require('./shopifyMutationDo');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['customerId'],
  ['address'],
]);

const shopifyCustomerAddressCreate = async (
  credsPayload,
  customerId,
  address,
  {
    apiVersion,
    setAsDefault = false,
    returnSchema = `
      address {
        id
        address1
        city
        zip
        countryCodeV2
      }
    `.trim(),
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    customerId,
    address,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return shopifyMutationDo(
    credsPayload,
    'customerAddressCreate',
    {
      mutationVariables: {
        customerId: {
          type: 'ID!',
          value: `gid://shopify/Customer/${ customerId }`,
        },
        address: {
          type: 'MailingAddressInput!',
          value: address,
        },
        setAsDefault: {
          type: 'Boolean',
          value: setAsDefault,
        },
      },
      returnSchema,
      apiVersion,
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  shopifyCustomerAddressCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/shopifyCustomerAddressCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "shopify.uk" },
    "customerId": "1234567890",
    "address": {
      "firstName": "Olaf",
      "lastName": "Snowman",
      "address1": "Karl Johans gate 1",
      "city": "Oslo",
      "zip": "0154",
      "countryCode": "NO"
    }
  }'
*/

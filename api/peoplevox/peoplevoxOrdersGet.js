const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { peoplevoxGet } = require('../peoplevox/peoplevoxGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const peoplevoxOrdersGet = async (
  credsPayload,
  peoplevoxGetOptions = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return peoplevoxGet(
    credsPayload,
    'Sales orders',
    peoplevoxGetOptions,
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  peoplevoxOrdersGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/peoplevoxOrdersGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "options": {
      "searchClause": "SalesOrderNumber.Equals(\"5977690603592\")"
    }
  }'

curl -X POST "http://localhost:8000/peoplevoxOrdersGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "options": {
      "searchClause": "CustomerPurchaseOrderReferenceNumber.StartsWith(\"#547\")"
    }
  }'

curl -X POST "http://localhost:8000/peoplevoxOrdersGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "options": {
      "searchClause": "ServiceType.Equals(\"3J35\") AND Status.Equals(5)"
    }
  }'
*/
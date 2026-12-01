const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { peoplevoxGet } = require('../peoplevox/peoplevoxGet');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
]);

const peoplevoxItemsGet = async (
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
    'Item types',
    peoplevoxGetOptions,
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  peoplevoxItemsGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/peoplevoxItemsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" }
  }'

curl -X POST "http://localhost:8000/peoplevoxItemsGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "options": {
      "searchClause": "ItemCode.StartsWith(\"EXDAL355-1-\")"
    }
  }'
*/
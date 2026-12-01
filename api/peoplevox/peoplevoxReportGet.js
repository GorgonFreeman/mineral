const { credsValidator } = require('../validators');
const { ArgsWarden, getWithLocalCachedFile } = require('../utils');
const { peoplevoxClient } = require('../peoplevox/peoplevox.utils');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['reportName'],
]);

const peoplevoxReportGet = async (
  credsPayload,
  reportName,
  {
    searchClause,
    perPage,
    filter,
    orderBy,
    columns,
    fetchClient = peoplevoxClient,
    useLocalCachedFile,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    reportName,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return getWithLocalCachedFile(
    useLocalCachedFile,
    () => fetchClient.fetch({
      requestPayload: {
        method: 'post',
        body: {
          getReportRequest: {
            TemplateName: reportName,
            ...(searchClause ? { SearchClause: searchClause } : {}),
            ...(perPage ? { ItemsPerPage: perPage } : {}),
            ...(filter ? { FilterClause: filter } : {}),
            ...(orderBy ? { OrderBy: orderBy } : {}),
            ...(columns ? { Columns: columns.join(',') } : {}),
          },
        },
      },
      context: {
        credsPayload,
        action: 'GetReportData',
      },
    }),
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  peoplevoxReportGet,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/peoplevoxReportGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "reportName": "Item inventory summary"
  }'

curl -X POST "http://localhost:8000/peoplevoxReportGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "reportName": "Despatch summary",
    "options": {
      "searchClause": "([Salesorder number].Equals(\"11221660500337\"))",
      "perPage": 50,
      "columns": ["Salesorder number", "Despatch number", "Tracking number"]
    }
  }'

  Item movement history (sku + PrimarySite):
  curl -s -X POST "http://localhost:8000/peoplevoxReportGet" \
    -H "Content-Type: application/json" \
    -d '{
      "credsPayload": { "credsPath": "peoplevox" },
      "reportName": "Item movement history",
      "options": {
        "searchClause": "([Item code].Equals(\"F1ZZ-BUZZ-1\") AND [Site reference].Equals(\"PrimarySite\") AND [Comments] != '\''Despatched'\'' AND [Comments] != '\''Picking'\'' AND ![Comments].Contains(\"pack bench\"))",
        "orderBy": "[Date timestamp] desc",
        "perPage": 20,
        "columns": [
          "Item code",
          "Date timestamp",
          "From",
          "To",
          "Quantity",
          "Comments",
          "Site reference",
          "Sales order number"
        ]
      }
    }'
*/

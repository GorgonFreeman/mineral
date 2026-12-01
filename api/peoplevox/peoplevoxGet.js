const { credsValidator } = require('../validators');
const { ArgsWarden } = require('../utils');
const { peoplevoxClient } = require('../peoplevox/peoplevox.utils');
const {
  GET_DATA_ITEMS_PER_PAGE_ALL,
  GET_DATA_PAGE_NO_DEFAULT,
} = require('../peoplevox/peoplevox.constants');

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['templateName'],
]);

const peoplevoxGet = async (
  credsPayload,
  templateName,
  {
    searchClause = '',
    pageNo = GET_DATA_PAGE_NO_DEFAULT,
    itemsPerPage = GET_DATA_ITEMS_PER_PAGE_ALL,
    fetchClient = peoplevoxClient,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    templateName,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return fetchClient.fetch({
    requestPayload: {
      method: 'post',
      body: {
        getRequest: {
          TemplateName: templateName,
          PageNo: pageNo,
          ItemsPerPage: itemsPerPage,
          SearchClause: searchClause,
        },
      },
    },
    context: {
      credsPayload,
      action: 'GetData',
    },
  });
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  peoplevoxGet,
  funcApiConfig,
};

/*
  Default itemsPerPage is 0 (all matching rows). Override for paging, e.g. itemsPerPage: 100, pageNo: 2.

curl -X POST "http://localhost:8000/peoplevoxGet" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "peoplevox" },
    "templateName": "Sales orders",
    "options": {
      "searchClause": "SalesOrderNumber.Equals(\"5977690603592\")"
    }
  }'
*/
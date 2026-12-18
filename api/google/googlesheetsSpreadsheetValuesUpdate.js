// https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/update

const { ArgsWarden, objHasAny } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleSheets, googleApiCall } = require('../google/google.utils');

const spreadsheetIdentifierValidator = (spreadsheetIdentifier) => {
  return objHasAny(spreadsheetIdentifier, ['spreadsheetId']);
};

const dataValidator = (data) => {
  return objHasAny(data, ['range']) && Array.isArray(data.values);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['spreadsheetIdentifier', spreadsheetIdentifierValidator],
  ['data', dataValidator],
]);

const googlesheetsSpreadsheetValuesUpdate = async (
  credsPayload,
  spreadsheetIdentifier,
  data,
  {
    valueInputOption = 'USER_ENTERED', // USER_ENTERED parses formulas, numbers and dates; RAW stores as-is
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    spreadsheetIdentifier,
    data,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { spreadsheetId } = spreadsheetIdentifier;
  const { range, values } = data;

  const { client, error } = await getGoogleSheets(credsPayload);

  if (error) {
    return error;
  }

  return googleApiCall(() => client.spreadsheets.values.update({
    spreadsheetId,
    range,
    valueInputOption,
    requestBody: {
      values,
    },
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlesheetsSpreadsheetValuesUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlesheetsSpreadsheetValuesUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "spreadsheetIdentifier": { "spreadsheetId": "ABC123" },
    "data": { "range": "Sheet1!A1", "values": [["Total", "=SUM(B2:B10)"]] }
  }'
*/

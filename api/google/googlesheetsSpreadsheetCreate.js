// https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/create

const { ArgsWarden, arrayToChunks, objHasAny } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleDrive, getGoogleSheets, googleApiCall } = require('../google/google.utils');

const MAX_ROWS_PER_UPDATE = 5000;

const spreadsheetValidator = (spreadsheet) => {
  return Boolean(spreadsheet?.title);
};

const dataValidator = (data) => {
  return objHasAny(data, ['objArray']) && Array.isArray(data.objArray);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['spreadsheet', spreadsheetValidator],
  ['data', dataValidator],
]);

const googlesheetsSpreadsheetCreate = async (
  credsPayload,
  spreadsheet,
  data,
  {
    sheetName = 'Sheet1',
    folderId,
  } = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    spreadsheet,
    data,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { title } = spreadsheet;
  const { objArray } = data;
  const { client, error } = await getGoogleSheets(credsPayload);

  if (error) {
    return error;
  }

  const headers = [];
  const seenHeaders = new Set();
  for (const obj of objArray) {
    if (!obj || typeof obj !== 'object') {
      continue;
    }
    for (const key of Object.keys(obj)) {
      if (!seenHeaders.has(key)) {
        seenHeaders.add(key);
        headers.push(key);
      }
    }
  }

  if (!headers.length) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_OBJ_ARRAY',
        message: 'objArray contains no valid objects with keys',
      },
    };
  }

  const values = [
    headers,
    ...objArray.map((obj) => {
      return headers.map((header) => {
        const value = obj?.[header];
        return value === null || value === undefined ? '' : value;
      });
    }),
  ];

  let spreadsheetId;
  let sheetId;

  // A service account has no Drive quota, so a shared-drive folder has to own the file.
  if (folderId) {
    const { client: driveClient, error: driveError } = await getGoogleDrive(credsPayload);

    if (driveError) {
      return driveError;
    }

    const fileResponse = await googleApiCall(() => driveClient.files.create({
      requestBody: {
        name: String(title),
        mimeType: 'application/vnd.google-apps.spreadsheet',
        parents: [folderId],
      },
      supportsAllDrives: true,
      fields: 'id',
    }));

    if (!fileResponse.ok) {
      return fileResponse;
    }

    spreadsheetId = fileResponse.data.id;

    const existingResponse = await googleApiCall(() => client.spreadsheets.get({ spreadsheetId }));

    if (!existingResponse.ok) {
      return existingResponse;
    }

    sheetId = existingResponse.data.sheets?.[0]?.properties?.sheetId;

    const renameResponse = await googleApiCall(() => client.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            updateSheetProperties: {
              properties: {
                sheetId,
                title: String(sheetName),
                gridProperties: {
                  frozenRowCount: 1,
                  rowCount: values.length,
                  columnCount: headers.length,
                },
              },
              fields: 'title,gridProperties.frozenRowCount,gridProperties.rowCount,gridProperties.columnCount',
            },
          },
        ],
      },
    }));

    if (!renameResponse.ok) {
      return renameResponse;
    }
  } else {
    const createResponse = await googleApiCall(() => client.spreadsheets.create({
      requestBody: {
        properties: {
          title: String(title),
        },
        sheets: [
          {
            properties: {
              title: String(sheetName),
              gridProperties: {
                frozenRowCount: 1,
                rowCount: values.length,
                columnCount: headers.length,
              },
            },
          },
        ],
      },
    }));

    if (!createResponse.ok) {
      return createResponse;
    }

    spreadsheetId = createResponse.data.spreadsheetId;
    sheetId = createResponse.data.sheets?.[0]?.properties?.sheetId;
  }
  const chunks = arrayToChunks(values, MAX_ROWS_PER_UPDATE);

  let updateResponse;

  for (const [chunkIndex, chunk] of chunks.entries()) {
    updateResponse = await googleApiCall(() => client.spreadsheets.values.update({
      spreadsheetId,
      range: `'${ sheetName }'!A${ (chunkIndex * MAX_ROWS_PER_UPDATE) + 1 }`,
      valueInputOption: 'RAW',
      requestBody: {
        values: chunk,
      },
    }));

    if (!updateResponse.ok) {
      return updateResponse;
    }
  }

  const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${ spreadsheetId }/edit#gid=${ sheetId }`;

  return {
    ok: true,
    data: {
      spreadsheetId,
      sheetId,
      sheetName: String(sheetName),
      spreadsheetUrl,
      rowsAdded: values.length,
      columnsAdded: headers.length,
      updateResponse: updateResponse.data,
    },
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googlesheetsSpreadsheetCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googlesheetsSpreadsheetCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "spreadsheet": { "title": "Fruits" },
    "data": { "objArray": [{ "fruit": "apple", "colour": "red" }] },
    "options": { "sheetName": "Fruits", "folderId": "SHARED_DRIVE_ID" }
  }'
*/

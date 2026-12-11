// https://developers.google.com/workspace/admin/directory/reference/rest/v1/users/insert

const crypto = require('crypto');
const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleAdminDirectory, googleApiCall } = require('../google/google.utils');

const userDataValidator = (userData) => {
  return Boolean(
    userData?.primaryEmail
    && userData?.name?.givenName
    && userData?.name?.familyName,
  );
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['userData', userDataValidator],
]);

const generatePassword = () => crypto.randomBytes(12).toString('base64url');

// If userData.password is omitted, a random one is generated, returned as
// data.generatedPassword, and the user must change it at first sign-in.
const googleworkspaceUserCreate = async (
  credsPayload,
  subject,
  userData,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    userData,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGoogleAdminDirectory(credsPayload, { subject });

  if (error) {
    return error;
  }

  const generatedPassword = userData.password ? undefined : generatePassword();

  const response = await googleApiCall(() => client.users.insert({
    requestBody: {
      ...userData,
      ...generatedPassword && {
        password: generatedPassword,
        changePasswordAtNextLogin: userData.changePasswordAtNextLogin ?? true,
      },
    },
  }));

  if (!response.ok || !generatedPassword) {
    return response;
  }

  return {
    ...response,
    data: {
      ...response.data,
      generatedPassword,
    },
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googleworkspaceUserCreate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googleworkspaceUserCreate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "giovanni@teamrocket.jp",
    "userData": {
      "primaryEmail": "james@teamrocket.jp",
      "name": { "givenName": "James", "familyName": "Kojiro" },
      "orgUnitPath": "/"
    }
  }'
*/

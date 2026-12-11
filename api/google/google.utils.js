const { google } = require('googleapis');
const { credsFromPayload } = require('../utils');
const { GOOGLE_SCOPES } = require('../google/google.constants');

const invalidCredsResponse = () => ({
  ok: false,
  error: {
    code: 'INVALID_CREDS',
    message: 'SERVICE_ACCOUNT_JSON is required on google creds.',
  },
});

const resolveServiceAccountJson = async (credsPayload) => {
  const creds = await credsFromPayload(credsPayload);

  if (!creds?.SERVICE_ACCOUNT_JSON) {
    return null;
  }

  return creds.SERVICE_ACCOUNT_JSON;
};

const buildGoogleAuth = (
  serviceAccountJson,
  {
    scopes,
    subject,
  },
) => {
  if (subject) {
    return new google.auth.JWT({
      email: serviceAccountJson.client_email,
      key: serviceAccountJson.private_key,
      scopes,
      subject,
    });
  }

  return new google.auth.GoogleAuth({
    credentials: serviceAccountJson,
    scopes,
  });
};

const getGoogleAuth = async (
  credsPayload,
  {
    scopes,
    subject,
  },
) => {
  const serviceAccountJson = await resolveServiceAccountJson(credsPayload);

  if (!serviceAccountJson) {
    return { error: invalidCredsResponse() };
  }

  return {
    auth: buildGoogleAuth(serviceAccountJson, { scopes, subject }),
  };
};

const getGoogleSheets = async (credsPayload) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.sheets,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.sheets({ version: 'v4', auth }),
  };
};

const getGoogleDrive = async (credsPayload) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.drive,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.drive({ version: 'v3', auth }),
  };
};

const getGoogleCalendar = async (
  credsPayload,
  {
    subject,
  } = {},
) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.calendar,
    subject,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.calendar({ version: 'v3', auth }),
  };
};

const getGoogleAnalyticsData = async (
  credsPayload,
  {
    subject,
  } = {},
) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.analytics,
    subject,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.analyticsdata({ version: 'v1beta', auth }),
  };
};

const getGmail = async (
  credsPayload,
  {
    subject,
    scopes = GOOGLE_SCOPES.gmailSettings,
  } = {},
) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes,
    subject,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.gmail({ version: 'v1', auth }),
  };
};

const getGoogleCloudBilling = async (credsPayload) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.cloudBilling,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.cloudbilling({ version: 'v1', auth }),
  };
};

const getGoogleBigquery = async (credsPayload) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.bigquery,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.bigquery({ version: 'v2', auth }),
  };
};

const getGoogleRecommender = async (credsPayload) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.cloudPlatform,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.recommender({ version: 'v1', auth }),
  };
};

// Generic Google Cloud client (cloud-platform scope), e.g. ('cloudfunctions', 'v2')
const getGoogleCloudClient = async (credsPayload, apiName, version) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.cloudPlatform,
  });

  if (error) {
    return { error };
  }

  return {
    client: google[apiName]({ version, auth }),
  };
};

// Admin SDK Directory API. subject must be a Workspace admin (domain-wide delegation).
const getGoogleAdminDirectory = async (
  credsPayload,
  {
    subject,
  } = {},
) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.adminDirectoryUser,
    subject,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.admin({ version: 'directory_v1', auth }),
  };
};

// Admin SDK Directory API (groups). subject must be a Workspace admin.
const getGoogleAdminDirectoryGroups = async (
  credsPayload,
  {
    subject,
  } = {},
) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.adminDirectoryGroup,
    subject,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.admin({ version: 'directory_v1', auth }),
  };
};

// Groups Settings API. subject must be a Workspace admin.
const getGoogleGroupsSettings = async (
  credsPayload,
  {
    subject,
  } = {},
) => {
  const { auth, error } = await getGoogleAuth(credsPayload, {
    scopes: GOOGLE_SCOPES.groupsSettings,
    subject,
  });

  if (error) {
    return { error };
  }

  return {
    client: google.groupssettings({ version: 'v1', auth }),
  };
};

// Runs fn over items with limited concurrency
const mapWithConcurrency = async (items, limit, fn) => {
  const results = new Array(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const i = index++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
};

const googleApiCall = async (promiseFn) => {
  try {
    const response = await promiseFn();
    return {
      ok: true,
      data: response?.data ?? response,
    };
  } catch (error) {
    return {
      ok: false,
      error: {
        code: 'GOOGLE_API_ERROR',
        message: error.message,
        details: error.response?.data ?? error.errors ?? error,
      },
    };
  }
};

module.exports = {
  resolveServiceAccountJson,
  getGoogleSheets,
  getGoogleDrive,
  getGoogleCalendar,
  getGoogleAnalyticsData,
  getGmail,
  getGoogleCloudBilling,
  getGoogleBigquery,
  getGoogleRecommender,
  getGoogleCloudClient,
  getGoogleAdminDirectory,
  getGoogleAdminDirectoryGroups,
  getGoogleGroupsSettings,
  mapWithConcurrency,
  googleApiCall,
  invalidCredsResponse,
};

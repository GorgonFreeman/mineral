const GOOGLE_SCOPES = {
  sheets: ['https://www.googleapis.com/auth/spreadsheets'],
  drive: ['https://www.googleapis.com/auth/drive'],
  calendar: ['https://www.googleapis.com/auth/calendar'],
  analytics: ['https://www.googleapis.com/auth/analytics'],
  gmailSettings: ['https://www.googleapis.com/auth/gmail.settings.basic'],
  gmailReadonly: ['https://www.googleapis.com/auth/gmail.readonly'],
  gmailSettingsSharing: ['https://www.googleapis.com/auth/gmail.settings.sharing'],
  gmailModify: ['https://www.googleapis.com/auth/gmail.modify'],
  cloudBilling: ['https://www.googleapis.com/auth/cloud-billing.readonly'],
  bigquery: ['https://www.googleapis.com/auth/bigquery'],
  cloudPlatform: ['https://www.googleapis.com/auth/cloud-platform'],
  adminDirectoryUser: ['https://www.googleapis.com/auth/admin.directory.user'],
  adminDirectoryGroup: ['https://www.googleapis.com/auth/admin.directory.group'],
  groupsSettings: ['https://www.googleapis.com/auth/apps.groups.settings'],
};

const MAX_PER_PAGE = 1000;
const ADMIN_DIRECTORY_MAX_PER_PAGE = 500;

module.exports = {
  GOOGLE_SCOPES,
  MAX_PER_PAGE,
  ADMIN_DIRECTORY_MAX_PER_PAGE,
};

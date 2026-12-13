// https://developers.google.com/gmail/api/reference/rest/v1/users.messages/send
// Sends as `subject` (via domain-wide delegation). message.from may be any
// "Send mail as" address set up on that user, e.g. a shared group address.

const crypto = require('crypto');
const { ArgsWarden } = require('../utils');
const { credsValidator } = require('../validators');
const { GOOGLE_SCOPES } = require('../google/google.constants');
const { getGmail, googleApiCall } = require('../google/google.utils');

const messageValidator = (message) => {
  return Boolean(
    message?.to
    && message?.subject
    && (message?.text || message?.html),
  );
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['subject'],
  ['message', messageValidator],
]);

const toList = (value) => [].concat(value || []).filter(Boolean).join(', ');

// RFC 2047 encoding for non-ASCII header values
const encodeHeader = (value) => {
  return /^[\x20-\x7E]*$/.test(value)
    ? value
    : `=?UTF-8?B?${ Buffer.from(value, 'utf8').toString('base64') }?=`;
};

const encodeAddress = (address) => {
  const match = /^\s*(.+?)\s*<([^>]+)>\s*$/.exec(address);
  return match
    ? `${ encodeHeader(match[1].replace(/^"|"$/g, '')) } <${ match[2] }>`
    : address;
};

const encodeAddresses = (value) => {
  return [].concat(value || []).filter(Boolean).map(encodeAddress).join(', ');
};

const base64Body = (content) => {
  return Buffer.from(content, 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n');
};

const bodyPart = (mimeType, content) => [
  `Content-Type: ${ mimeType }; charset="UTF-8"`,
  'Content-Transfer-Encoding: base64',
  '',
  base64Body(content),
].join('\r\n');

const buildRawMessage = ({
  from,
  to,
  cc,
  bcc,
  replyTo,
  subject,
  text,
  html,
  inReplyTo,
  references,
}) => {
  const headers = [
    ...from ? [`From: ${ encodeAddress(from) }`] : [],
    `To: ${ encodeAddresses(to) }`,
    ...toList(cc) ? [`Cc: ${ encodeAddresses(cc) }`] : [],
    ...toList(bcc) ? [`Bcc: ${ encodeAddresses(bcc) }`] : [],
    ...replyTo ? [`Reply-To: ${ encodeAddresses(replyTo) }`] : [],
    `Subject: ${ encodeHeader(subject) }`,
    ...inReplyTo ? [`In-Reply-To: ${ inReplyTo }`] : [],
    ...(references || inReplyTo) ? [`References: ${ references || inReplyTo }`] : [],
    'MIME-Version: 1.0',
  ];

  let body;
  if (text && html) {
    const boundary = `mineral_${ crypto.randomBytes(12).toString('hex') }`;
    headers.push(`Content-Type: multipart/alternative; boundary="${ boundary }"`);
    body = [
      `--${ boundary }`,
      bodyPart('text/plain', text),
      `--${ boundary }`,
      bodyPart('text/html', html),
      `--${ boundary }--`,
      '',
    ].join('\r\n');
  } else {
    const [mimeType, content] = html ? ['text/html', html] : ['text/plain', text];
    headers.push(
      `Content-Type: ${ mimeType }; charset="UTF-8"`,
      'Content-Transfer-Encoding: base64',
    );
    body = base64Body(content);
  }

  return Buffer.from(`${ headers.join('\r\n') }\r\n\r\n${ body }`, 'utf8').toString('base64url');
};

// message: { from, to, cc, bcc, replyTo, subject, text, html, threadId, inReplyTo, references }
// to/cc/bcc accept a string or an array. To reply in a thread, pass threadId and
// inReplyTo (the original's Message-ID header) and keep the same subject.
const gmailMessageSend = async (
  credsPayload,
  subject,
  message,
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    subject,
    message,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const { client, error } = await getGmail(credsPayload, {
    subject,
    scopes: GOOGLE_SCOPES.gmailModify,
  });

  if (error) {
    return error;
  }

  return googleApiCall(() => client.users.messages.send({
    userId: 'me',
    requestBody: {
      raw: buildRawMessage(message),
      ...message.threadId && { threadId: message.threadId },
    },
  }));
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  gmailMessageSend,
  funcApiConfig,
  buildRawMessage,
};

/*
curl -X POST "http://localhost:8000/gmailMessageSend" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "subject": "jessie@teamrocket.jp",
    "message": {
      "from": "Team Rocket <twerp-sightings@teamrocket.jp>",
      "to": "ash@pallettown.jp",
      "bcc": "twerp-sightings@teamrocket.jp",
      "subject": "Your Pikachu has been selected",
      "text": "Congratulations! Please bring Pikachu to the Viridian City gym at noon."
    }
  }'
*/

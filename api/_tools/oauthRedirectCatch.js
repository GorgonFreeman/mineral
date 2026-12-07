const { logDeep } = require('../utils');

const queryFromReq = (req) => {
  const host = req?.headers?.host || 'localhost';
  const url = new URL(req?.url || '/', `http://${ host }`);
  return Object.fromEntries(url.searchParams.entries());
};

const defaultOauthRedirectHandler = async ({
  code,
  state,
  error,
  errorDescription,
  query,
}) => {
  if (error) {
    return {
      ok: false,
      error: {
        code: 'OAUTH_ERROR',
        message: errorDescription || error,
        details: {
          error,
          errorDescription,
          state,
          query,
        },
      },
    };
  }

  return {
    ok: true,
    data: {
      code,
      state,
      error,
      errorDescription,
      query,
    },
  };
};

let catchHandler = defaultOauthRedirectHandler;

const setOauthRedirectCatchHandler = (handler) => {
  if (handler != null && typeof handler !== 'function') {
    throw new Error('oauthRedirectCatch handler must be a function');
  }

  catchHandler = handler || defaultOauthRedirectHandler;
  return catchHandler;
};

const oauthRedirectCatch = async (req, options = {}) => {
  const query = queryFromReq(req);

  console.log('oauthRedirectCatch', {
    method: req?.method,
    url: req?.url,
    headers: req?.headers,
    query,
    body: req?.body,
  });
  logDeep({
    oauthRedirectCatchQuery: query,
  });

  const payload = {
    code: query.code ?? null,
    state: query.state ?? null,
    error: query.error ?? null,
    errorDescription: query.error_description ?? null,
    query,
  };

  const handler = (
    typeof options.handler === 'function'
      ? options.handler
      : catchHandler
  );

  return handler(payload, {
    req,
  });
};

const funcApiConfig = {
  passThroughReq: true,
};

module.exports = {
  oauthRedirectCatch,
  setOauthRedirectCatchHandler,
  defaultOauthRedirectHandler,
  funcApiConfig,
};

/*
Redirect URI (behind ngrok HTTPS):
  https://YOUR_NGROK/oauthRedirectCatch

Swap the handler later if needed:
  const { setOauthRedirectCatchHandler } = require('./oauthRedirectCatch');
  setOauthRedirectCatchHandler(async (payload, { req }) => { ... });

curl "http://localhost:8000/oauthRedirectCatch?code=TEST_CODE&state=TEST_STATE"
*/

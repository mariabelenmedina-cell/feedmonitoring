const browserOrigin =
  typeof window !== 'undefined'
    ? window.location.origin
    : 'http://127.0.0.1:5174';
const hostname =
  typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const isLocalHostname = ['127.0.0.1', 'localhost', 'dev.groovinads.com'].includes(
  hostname,
);
const isGroovinadsHost = hostname.endsWith('.groovinads.com');
const modeEnv =
  import.meta.env.VITE_MODE_ENV ||
  (isLocalHostname ? 'localdev' : import.meta.env.MODE || 'production');
const defaultApiHost = 'https://api.groovinads.com/';
const authHosts = {
  production: 'https://auth.groovinads.com/',
  development: 'https://auth-dev.groovinads.com/',
  test: 'https://auth-test.groovinads.com/',
  localdev: 'https://auth.groovinads.com/',
};

function withTrailingSlash(value) {
  if (!value) {
    return '';
  }

  return value.endsWith('/') ? value : `${value}/`;
}

const inferredBaseUrl =
  isGroovinadsHost && !isLocalHostname ? withTrailingSlash(browserOrigin) : '';

const api = {
  localdev: {
    host:
      withTrailingSlash(import.meta.env.VITE_API_LOCALDEV_BASE_URL) ||
      withTrailingSlash(import.meta.env.VITE_API_BASE_URL) ||
      defaultApiHost,
  },
  development: {
    host:
      withTrailingSlash(import.meta.env.VITE_API_DEVELOPMENT_BASE_URL) ||
      withTrailingSlash(import.meta.env.VITE_API_BASE_URL) ||
      inferredBaseUrl ||
      defaultApiHost,
  },
  test: {
    host:
      withTrailingSlash(import.meta.env.VITE_API_TEST_BASE_URL) ||
      withTrailingSlash(import.meta.env.VITE_API_BASE_URL) ||
      inferredBaseUrl ||
      defaultApiHost,
  },
  production: {
    host:
      withTrailingSlash(import.meta.env.VITE_API_PRODUCTION_BASE_URL) ||
      withTrailingSlash(import.meta.env.VITE_API_BASE_URL) ||
      inferredBaseUrl ||
      defaultApiHost,
  },
};

const redirectPath =
  import.meta.env.VITE_AUTH_REDIRECT_URL ||
  authHosts[modeEnv] ||
  authHosts.production;

const authConfig = {
  api,
  apiBaseUrl: api[modeEnv]?.host || '',
  authBaseUrl: authHosts[modeEnv] || authHosts.production,
  authClientsPath: 'v2/auth/clients',
  authStatusPath: 'v2/auth/status',
  defaultClientId: import.meta.env.VITE_DEFAULT_CLIENT_ID || '',
  environment: modeEnv,
  feedMonitoringPath: import.meta.env.VITE_FEED_MONITORING_PATH || '',
  feedMonitoringPollingMs: Number.parseInt(
    import.meta.env.VITE_FEED_MONITORING_POLLING_MS || '60000',
    10,
  ),
  isGroovinadsHost,
  isLocalHostname,
  localPreviewEnabled:
    modeEnv === 'localdev' &&
    browserOrigin.startsWith('http://') &&
    import.meta.env.VITE_LOCAL_PREVIEW_AUTH !== 'false',
  redirectPath,
};

export default authConfig;

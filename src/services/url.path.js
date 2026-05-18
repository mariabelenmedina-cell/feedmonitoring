import Cookies from 'js-cookie';
import authConfig from '../../authConfig';

const refererKey = 'RefererFallback';
const basePath = authConfig.api[authConfig.environment]?.host || '';
const sharedCookieDomain = '.groovinads.com';

function normalizeRelativePath(value) {
  return String(value || '').replace(/^\/+/, '');
}

function canUseSharedGroovinadsCookie() {
  return typeof window !== 'undefined' && authConfig.isGroovinadsHost;
}

export function isAllowedRedirectUrl(value = '') {
  if (!value) {
    return false;
  }

  try {
    const targetUrl = new URL(value, window.location.origin);
    const isHttp = ['http:', 'https:'].includes(targetUrl.protocol);
    const isGroovinadsDomain =
      targetUrl.hostname === 'groovinads.com' ||
      targetUrl.hostname.endsWith('.groovinads.com');
    const isLocalDevHost = ['127.0.0.1', 'localhost', 'dev.groovinads.com'].includes(
      targetUrl.hostname,
    );

    return isHttp && (isGroovinadsDomain || isLocalDevHost);
  } catch {
    return false;
  }
}

const urlPath = {
  authClients: `${basePath}${normalizeRelativePath(authConfig.authClientsPath)}`,
  authStatus: `${basePath}${authConfig.authStatusPath}`,
  headers: {
    headers: {
      Accept: 'application/json',
      'Accept-Language': 'es',
      'Content-Type': 'application/json',
    },
    withCredentials: true,
  },
};

export function resolveApiUrl(pathOrUrl = '') {
  if (!pathOrUrl) {
    return '';
  }

  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }

  return `${basePath}${normalizeRelativePath(pathOrUrl)}`;
}

export function buildHeaders(clientId = '') {
  const headers = { ...urlPath.headers.headers };

  if (clientId) {
    headers['x-id-clients'] = String(clientId);
  }

  return {
    ...urlPath.headers,
    headers,
  };
}

export function saveRefererFallback() {
  const fallbackUrl = window.location.href;

  if (!isAllowedRedirectUrl(fallbackUrl)) {
    return;
  }

  sessionStorage.setItem(refererKey, fallbackUrl);

  if (canUseSharedGroovinadsCookie()) {
    Cookies.set(refererKey, fallbackUrl, {
      domain: sharedCookieDomain,
      path: '/',
      sameSite: 'Lax',
      secure: true,
    });
  }
}

export function getRefererFallback() {
  const cookieValue = canUseSharedGroovinadsCookie() ? Cookies.get(refererKey) : '';
  const storedValue = cookieValue || sessionStorage.getItem(refererKey) || '';

  return isAllowedRedirectUrl(storedValue) ? storedValue : '/';
}

export function clearRefererFallback() {
  sessionStorage.removeItem(refererKey);

  if (canUseSharedGroovinadsCookie()) {
    Cookies.remove(refererKey, {
      domain: sharedCookieDomain,
      path: '/',
    });
  }
}

export default urlPath;

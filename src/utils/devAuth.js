import authConfig from '../../authConfig';

export function applyLocalDevCookie() {
  const devCookie = import.meta.env.VITE_DEV_COOKIE;

  if (authConfig.environment !== 'localdev' || !devCookie) {
    return;
  }

  const cookieName = devCookie.split('=')[0]?.trim();

  if (cookieName && document.cookie.includes(`${cookieName}=`)) {
    return;
  }

  document.cookie = devCookie;
}

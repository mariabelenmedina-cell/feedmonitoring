import axios from 'axios';
import authConfig from '../../authConfig';
import { extractClients, extractProfile } from './helpers';
import urlPath, { buildHeaders } from './url.path';

export async function authStatus(clientId = '') {
  if (!authConfig.apiBaseUrl) {
    throw new Error(
      'Falta configurar VITE_API_BASE_URL para validar la sesion fuera de un dominio groovinads.com.',
    );
  }

  const response = await axios.get(
    urlPath.authStatus,
    buildHeaders(clientId || authConfig.defaultClientId),
  );

  const contentType = response.headers?.['content-type'] || '';

  if (contentType && !contentType.includes('application/json')) {
    throw new Error(
      'El endpoint de auth respondio algo distinto de JSON. Revisa VITE_API_BASE_URL.',
    );
  }

  const payload = response.data || {};
  const profile = extractProfile(payload);

  if (!profile) {
    throw new Error('Auth status response did not include a profile');
  }

  return { payload, profile, response };
}

export async function authClients(clientId = '') {
  if (!authConfig.apiBaseUrl) {
    throw new Error(
      'Falta configurar VITE_API_BASE_URL para consultar clientes fuera de un dominio groovinads.com.',
    );
  }

  const response = await axios.get(
    urlPath.authClients,
    buildHeaders(clientId || authConfig.defaultClientId),
  );
  const payload = response.data || {};

  return {
    clients: extractClients(payload),
    payload,
    response,
  };
}

import axios from 'axios';
import urlPath, { buildHeaders } from './url.path';

export function extractProfile(payload) {
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const candidates = [
    payload.profile,
    payload.user,
    payload.data?.profile,
    payload.data?.user,
    payload.data,
  ];

  return candidates.find(
    (candidate) => candidate && typeof candidate === 'object',
  );
}

export function getFirstClientId(profile) {
  const collection =
    extractClients(profile).length > 0
      ? extractClients(profile)
      : profile?.clientIds || profile?.client_ids || profile?.accounts || [];

  if (!Array.isArray(collection) || collection.length === 0) {
    return '';
  }

  const first = collection[0];

  if (typeof first === 'string' || typeof first === 'number') {
    return String(first);
  }

  return String(first?.id || first?.clientId || first?.value || '');
}

export function getProfileName(profile) {
  return (
    profile?.fullName ||
    profile?.name ||
    profile?.email ||
    profile?.username ||
    'Usuario autenticado'
  );
}

export function normalizeClient(candidate) {
  if (typeof candidate === 'string' || typeof candidate === 'number') {
    return {
      id: String(candidate),
      name: `Cliente ${candidate}`,
    };
  }

  if (!candidate || typeof candidate !== 'object') {
    return null;
  }

  const id =
    candidate.id ||
    candidate.clientId ||
    candidate.client_id ||
    candidate.value ||
    candidate.owner;

  if (!id) {
    return null;
  }

  return {
    id: String(id),
    name:
      candidate.name ||
      candidate.clientName ||
      candidate.client_name ||
      candidate.label ||
      candidate.accountName ||
      candidate.businessName ||
      `Cliente ${id}`,
  };
}

export function extractClients(payload) {
  if (!payload || typeof payload !== 'object') {
    return [];
  }

  const collections = [
    payload.clients,
    payload.clientIds,
    payload.client_ids,
    payload.accounts,
    payload.data?.clients,
    payload.data?.items,
    payload.data?.accounts,
    payload.items,
    payload.results,
    payload.data,
  ];

  const selectedCollection = collections.find((collection) => Array.isArray(collection));

  if (!selectedCollection) {
    return [];
  }

  const seenIds = new Set();

  return selectedCollection
    .map(normalizeClient)
    .filter((client) => {
      if (!client || seenIds.has(client.id)) {
        return false;
      }

      seenIds.add(client.id);
      return true;
    });
}

export function buildAuthHeaders(clientId) {
  return clientId ? { 'x-id-clients': String(clientId) } : {};
}

export async function GET({ url, clientId = '' }) {
  return axios
    .get(url, clientId ? buildHeaders(clientId) : urlPath.headers)
    .then(({ data }) => data)
    .catch((error) => Promise.reject(error));
}

export async function POST({ url, data, clientId = '' }) {
  return axios
    .post(url, data, clientId ? buildHeaders(clientId) : urlPath.headers)
    .then(({ data: responseData }) => responseData)
    .catch((error) => Promise.reject(error));
}

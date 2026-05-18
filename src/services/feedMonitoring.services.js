import authConfig from '../../authConfig';
import { GET } from './helpers';
import { resolveApiUrl } from './url.path';

function pickFirstValue(record, paths) {
  for (const path of paths) {
    if (path.includes('.')) {
      const nestedValue = path.split('.').reduce((value, key) => value?.[key], record);
      if (nestedValue !== undefined && nestedValue !== null && nestedValue !== '') {
        return nestedValue;
      }
      continue;
    }

    const value = record?.[path];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return '';
}

function toNumber(value, fallback = 0) {
  const numeric = Number.parseInt(value, 10);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function toIsoDate(value) {
  if (!value) {
    return new Date().toISOString();
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function normalizeFrequency(value) {
  if (typeof value === 'number') {
    return `${value} hours`;
  }

  const numeric = Number.parseInt(value, 10);

  if (Number.isFinite(numeric) && !String(value).includes('hour') && !String(value).includes('day')) {
    return `${numeric} hours`;
  }

  return value || '24 hours';
}

function normalizeStatus(value, offers) {
  const normalized = String(value || '').trim().toLowerCase();

  if (!normalized) {
    return offers === 0 ? 'Error' : 'Healthy';
  }

  if (['healthy', 'ok', 'success', 'active'].includes(normalized)) {
    return 'Healthy';
  }

  if (['warning', 'warn', 'stale'].includes(normalized)) {
    return 'Warning';
  }

  if (['error', 'failed', 'inactive', 'disabled'].includes(normalized)) {
    return 'Error';
  }

  return value;
}

function extractFeedCollection(payload) {
  const collections = [
    payload,
    payload?.feeds,
    payload?.records,
    payload?.items,
    payload?.results,
    payload?.data?.feeds,
    payload?.data?.records,
    payload?.data?.items,
    payload?.data?.results,
    payload?.data?.sources,
    payload?.data?.dataSources,
    payload?.sources,
    payload?.data,
  ];

  const selectedCollection = collections.find((collection) => Array.isArray(collection));

  if (!selectedCollection) {
    throw new Error(
      'El payload remoto no contiene una coleccion reconocible de feeds. Configura el endpoint o adapta la normalizacion.',
    );
  }

  return selectedCollection;
}

export function normalizeFeedRecord(record, fallbackClientId = '', index = 0) {
  const offers = toNumber(
    pickFirstValue(record, [
      'offers',
      'offerCount',
      'offer_count',
      'totalOffers',
      'products',
      'productCount',
    ]),
  );

  const normalizedRecord = {
    id: String(
      pickFirstValue(record, [
        'id',
        'dataSourceId',
        'data_source_id',
        'feedId',
        'feed_id',
        'sourceId',
        'source_id',
      ]) || `${fallbackClientId || 'feed'}-${index + 1}`,
    ),
    clientId: String(
      pickFirstValue(record, [
        'clientId',
        'client_id',
        'ownerClientId',
        'owner_client_id',
        'client.id',
      ]) || fallbackClientId,
    ),
    accountName:
      pickFirstValue(record, [
        'accountName',
        'account_name',
        'clientName',
        'client_name',
        'account.name',
        'client.name',
      ]) || 'Cuenta sin nombre',
    name:
      pickFirstValue(record, [
        'name',
        'feedName',
        'feed_name',
        'sourceName',
        'source_name',
        'displayName',
        'title',
      ]) || 'Feed sin nombre',
    type:
      pickFirstValue(record, ['type', 'feedType', 'feed_type', 'sourceType', 'source_type']) ||
      'Desconocido',
    origin:
      pickFirstValue(record, ['origin', 'source', 'originId', 'origin_id', 'parentId', 'parent_id']) ||
      '-',
    owner:
      pickFirstValue(record, ['owner', 'ownerId', 'owner_id', 'createdBy', 'created_by']) || '-',
    country:
      pickFirstValue(record, ['country', 'countryCode', 'country_code', 'region']) || '-',
    updateFrequency: normalizeFrequency(
      pickFirstValue(record, [
        'updateFrequency',
        'update_frequency',
        'frequency',
        'slaHours',
        'sla_hours',
      ]),
    ),
    lastGoodUpdate: toIsoDate(
      pickFirstValue(record, [
        'lastGoodUpdate',
        'last_good_update',
        'lastUpdate',
        'last_update',
        'updatedAt',
        'updated_at',
      ]),
    ),
    offers,
    ads: toNumber(pickFirstValue(record, ['ads', 'adCount', 'ad_count', 'adsCount'])),
    campaigns: toNumber(
      pickFirstValue(record, ['campaigns', 'campaignCount', 'campaign_count']),
    ),
    status: normalizeStatus(
      pickFirstValue(record, ['status', 'state', 'health', 'healthStatus']),
      offers,
    ),
    isEnabled: Boolean(
      pickFirstValue(record, ['isEnabled', 'enabled', 'active', 'isActive']) ?? true,
    ),
  };

  return normalizedRecord;
}

export async function fetchFeedMonitoring(clientId = '') {
  const endpointUrl = resolveApiUrl(authConfig.feedMonitoringPath);

  if (!endpointUrl) {
    throw new Error(
      'Falta configurar VITE_FEED_MONITORING_PATH para cargar feeds remotos.',
    );
  }

  const payload = await GET({ clientId, url: endpointUrl });
  const records = extractFeedCollection(payload).map((record, index) =>
    normalizeFeedRecord(record, clientId, index),
  );

  return {
    payload,
    records,
  };
}

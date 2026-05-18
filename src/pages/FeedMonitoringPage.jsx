import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, PillComponent, Spinner } from 'groovinads-ui';
import * as XLSX from 'xlsx';
import authConfig from '../../authConfig';
import { useDefaults } from '../contexts';
import { feedSources } from '../mock/feedSources';
import { fetchFeedMonitoring } from '../services/feedMonitoring.services';

function parseFrequencyHours(label) {
  if (!label) {
    return 24;
  }

  const lower = label.toLowerCase();
  const amount = Number.parseInt(lower, 10);

  if (Number.isNaN(amount)) {
    return 24;
  }

  if (lower.includes('day')) {
    return amount * 24;
  }

  return amount;
}

function buildRows(records) {
  const now = new Date();

  return records.map((record) => {
    const lastUpdate = new Date(record.lastGoodUpdate);
    const updateAgeHours = Math.max(
      0,
      Math.round((now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60)),
    );
    const slaHours = parseFrequencyHours(record.updateFrequency);
    const isStale = updateAgeHours > slaHours;
    const hasZeroOffers = record.offers === 0;

    return {
      ...record,
      hasZeroOffers,
      isStale,
      displayStatus: hasZeroOffers
        ? 'Sin Skus'
        : isStale
          ? 'Desactualizado'
          : 'Óptimo',
      updateAgeHours,
    };
  });
}

function getStatusPriority(row) {
  if (row.hasZeroOffers) {
    return 0;
  }

  if (row.isStale) {
    return 1;
  }

  return 2;
}

function formatDate(value) {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatNumber(value) {
  return new Intl.NumberFormat('es-MX').format(value);
}

function slugify(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildFileSuffix({ statusFilter, typeFilter }) {
  const suffixes = [
    typeFilter !== 'all' ? slugify(typeFilter) : '',
    statusFilter !== 'all' ? slugify(statusFilter) : '',
  ].filter(Boolean);

  return suffixes.length > 0 ? `-${suffixes.join('-')}` : '';
}

function shiftDateByHours(isoValue, deltaHours) {
  const date = new Date(isoValue);
  date.setHours(date.getHours() + deltaHours);
  return date.toISOString();
}

function getMockSources(clientId = '') {
  if (!clientId) {
    return feedSources;
  }

  const scopedSources = feedSources.filter(
    (record) => String(record.clientId) === String(clientId),
  );

  return scopedSources.length > 0 ? scopedSources : feedSources;
}

function refreshMockSources(records) {
  return records.map((record, index) => {
    const offset = ((index % 5) - 2) * 2;
    const nextOffers = Math.max(0, record.offers + (index % 2 === 0 ? 180 : -140));
    const nextAds = Math.max(0, record.ads + (index % 3) - 1);
    const nextCampaigns = Math.max(0, record.campaigns + (index % 2 === 0 ? 1 : 0));

    return {
      ...record,
      offers: nextOffers,
      ads: nextAds,
      campaigns: nextCampaigns,
      lastGoodUpdate: shiftDateByHours(record.lastGoodUpdate, offset),
    };
  });
}

function KpiCard({ label, tone, value, helper, onClick }) {
  return (
    <div className="col-12 col-md-6 col-xl-3">
      <button type="button" className="feed-kpi-button" onClick={onClick}>
        <Card className={`h-100 feed-kpi-card feed-kpi-card-${tone}`} depth={1} size="full">
          <div className="feed-kpi-pill">{label}</div>
          <div className="feed-kpi-value">{value}</div>
          <div className="feed-kpi-helper">{helper}</div>
        </Card>
      </button>
    </div>
  );
}

function StatusBadge({ row }) {
  const tone = row.hasZeroOffers ? 'danger' : row.isStale ? 'warning' : 'success';
  const label = row.displayStatus;
  const className =
    tone === 'danger'
      ? 'feed-status-badge feed-status-danger'
      : tone === 'warning'
        ? 'feed-status-badge feed-status-warning'
      : 'feed-status-badge feed-status-success';

  return <span className={className}>{label}</span>;
}

export default function FeedMonitoringPage() {
  const { selectedClientId } = useDefaults();
  const tableSectionRef = useRef(null);
  const hasRemoteEndpoint = Boolean(authConfig.feedMonitoringPath);
  const pollingMs =
    Number.isFinite(authConfig.feedMonitoringPollingMs) &&
    authConfig.feedMonitoringPollingMs > 0
      ? authConfig.feedMonitoringPollingMs
      : 0;
  const [feedData, setFeedData] = useState(() => getMockSources(selectedClientId));
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [isExporting, setIsExporting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingRemote, setIsLoadingRemote] = useState(hasRemoteEndpoint);
  const [remoteError, setRemoteError] = useState('');
  const [dataMode, setDataMode] = useState(hasRemoteEndpoint ? 'remote' : 'mock');
  const [lastSyncedAt, setLastSyncedAt] = useState('');
  const rows = useMemo(() => buildRows(feedData), [feedData]);

  const loadRemoteFeeds = useCallback(
    async ({ fallbackToMock = true } = {}) => {
      setIsRefreshing(true);

      try {
        const { records } = await fetchFeedMonitoring(selectedClientId);
        setFeedData(records);
        setDataMode('remote');
        setRemoteError('');
        setLastSyncedAt(new Date().toISOString());
      } catch (error) {
        const detail =
          error?.response?.data?.message ||
          error?.message ||
          'No se pudieron cargar feeds remotos.';

        setRemoteError(detail);

        if (fallbackToMock) {
          setFeedData(getMockSources(selectedClientId));
          setDataMode('mock');
        }
      } finally {
        setIsLoadingRemote(false);
        setIsRefreshing(false);
      }
    },
    [selectedClientId],
  );

  useEffect(() => {
    setTypeFilter('all');
    setStatusFilter('all');
    setSearch('');

    if (!hasRemoteEndpoint) {
      setFeedData(getMockSources(selectedClientId));
      setDataMode('mock');
      setRemoteError('');
      setIsLoadingRemote(false);
      return;
    }

    setIsLoadingRemote(true);
    loadRemoteFeeds();
  }, [hasRemoteEndpoint, loadRemoteFeeds, selectedClientId]);

  useEffect(() => {
    if (!hasRemoteEndpoint || pollingMs === 0) {
      return undefined;
    }

    const timerId = window.setInterval(() => {
      loadRemoteFeeds({ fallbackToMock: false });
    }, pollingMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [hasRemoteEndpoint, loadRemoteFeeds, pollingMs]);

  const typeOptions = useMemo(
    () => ['all', ...new Set(rows.map((row) => row.type))],
    [rows],
  );

  const filteredRows = useMemo(
    () =>
      rows
        .filter((row) => {
          const matchesType = typeFilter === 'all' || row.type === typeFilter;
          const matchesStatus =
            statusFilter === 'all' ||
            (statusFilter === 'optimal' && !row.hasZeroOffers && !row.isStale) ||
            (statusFilter === 'outdated' && row.isStale) ||
            (statusFilter === 'no-skus' && row.hasZeroOffers);
          const matchesSearch =
            search.trim().length === 0 ||
            row.name.toLowerCase().includes(search.toLowerCase()) ||
            row.id.toString().includes(search) ||
            row.clientId.toString().includes(search) ||
            row.accountName.toLowerCase().includes(search.toLowerCase());

          return matchesType && matchesStatus && matchesSearch;
        })
        .sort((left, right) => {
          const byPriority = getStatusPriority(left) - getStatusPriority(right);

          if (byPriority !== 0) {
            return byPriority;
          }

          return right.updateAgeHours - left.updateAgeHours;
        }),
    [rows, search, statusFilter, typeFilter],
  );

  const issueCount = filteredRows.filter((row) => row.hasZeroOffers || row.isStale).length;
  const staleCount = filteredRows.filter((row) => row.isStale).length;
  const visibleAccounts = new Set(filteredRows.map((row) => row.accountName)).size;
  const visibleRows = useMemo(
    () => filteredRows.slice(0, rowsPerPage),
    [filteredRows, rowsPerPage],
  );

  const exportHeaders = [
    'Id Data Source',
    'Id cliente',
    'Cuenta',
    'Nombre',
    'Tipo de feed',
    'Origen',
    'Owner',
    'Pais',
    'Frec. actualizacion',
    'LastGoodUpdate',
    'Horas desde ultima actualizacion',
    'Ofertas',
    'Ads',
    'Campanas',
    'Status',
  ];

  const rowsToExport = filteredRows.map((row) => [
    row.id,
    row.clientId,
    row.accountName,
    row.name,
    row.type,
    row.origin,
    row.owner,
    row.country,
    row.updateFrequency,
    formatDate(row.lastGoodUpdate),
    row.updateAgeHours,
    row.offers,
    row.ads,
    row.campaigns,
    row.displayStatus,
  ]);

  const handleExportSummary = async () => {
    setIsExporting(true);

    try {
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.aoa_to_sheet([exportHeaders, ...rowsToExport]);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Resumen');

      const timestamp = new Date().toISOString().slice(0, 10);
      const filtersSuffix = buildFileSuffix({
        statusFilter,
        typeFilter,
      });

      XLSX.writeFile(
        workbook,
        `feed-monitoring-summary${filtersSuffix}-${timestamp}.xlsx`,
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleRefreshData = () => {
    if (hasRemoteEndpoint) {
      setIsLoadingRemote(true);
      loadRemoteFeeds();
      return;
    }

    setIsRefreshing(true);
    setFeedData((currentData) => refreshMockSources(currentData));
    setDataMode('mock');
    setLastSyncedAt(new Date().toISOString());
    window.setTimeout(() => {
      setIsRefreshing(false);
    }, 350);
  };

  const scrollToTable = useCallback(() => {
    tableSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  return (
    <div className="feed-monitoring-page d-flex flex-column gap-4">
      <section className="feed-page-header d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
        <div className="feed-page-heading">
          <p className="text-uppercase fw-semibold small text-body-secondary mb-1">
            Groovinads / Feed Monitoring
          </p>
          <h1 className="display-6 fw-semibold mb-0">Fuentes de datos monitoreadas</h1>
        </div>
        <div className="feed-page-actions d-flex gap-2 align-items-center flex-wrap justify-content-lg-end">
          <PillComponent color="blue">
            Monitoreo multicliente:
            {' '}
            {visibleAccounts}
            {' '}
            cuentas
          </PillComponent>
          <PillComponent color={dataMode === 'remote' ? 'green' : 'yellow'}>
            {dataMode === 'remote' ? 'Fuente remota' : 'Usando mock local'}
          </PillComponent>
          {lastSyncedAt && (
            <PillComponent color="neutral">
              Ultima sincronizacion: {formatDate(lastSyncedAt)}
            </PillComponent>
          )}
          <Button
            onClick={handleExportSummary}
            disabled={isExporting}
            processing={isExporting}
            variant="outline"
          >
            Exportar resumen
          </Button>
          <Button
            onClick={handleRefreshData}
            disabled={isRefreshing}
            processing={isRefreshing}
            variant="primary"
          >
            {hasRemoteEndpoint ? 'Actualizar feeds' : 'Actualizar mock data'}
          </Button>
        </div>
      </section>

      {!hasRemoteEndpoint && (
        <div className="alert alert-info alert-md mb-0 feed-message-banner" role="alert">
          <div className="alert-wrapper">
            <span>
              No hay endpoint remoto configurado. Define
              {' '}
              <code>VITE_FEED_MONITORING_PATH</code>
              {' '}
              para reemplazar el mock.
            </span>
          </div>
        </div>
      )}

      {remoteError && (
        <div className="alert alert-warning alert-md mb-0 feed-message-banner" role="alert">
          <div className="alert-wrapper">
            <span>
              La carga remota fallo y se mantiene el dashboard disponible con el mejor dato conocido.
              {' '}
              {remoteError}
            </span>
          </div>
        </div>
      )}

      {isLoadingRemote && (
        <div className="alert alert-secondary alert-md mb-0 feed-message-banner" role="alert">
          <div className="d-flex align-items-center gap-2">
            <Spinner scale={0.7} />
            <span>Cargando feeds remotos para el cliente seleccionado...</span>
          </div>
        </div>
      )}

      <section className="row g-3 justify-content-center feed-kpi-row">
        <KpiCard
          label="Feeds activos"
          tone="primary"
          value={filteredRows.length}
          helper="Fuentes visibles con los filtros actuales."
          onClick={scrollToTable}
        />
        <KpiCard
          label="Feeds con issues"
          tone="danger"
          value={issueCount}
          helper="Incluye feeds en status Sin Skus o Desactualizado."
          onClick={scrollToTable}
        />
        <KpiCard
          label="Feeds desactualizados"
          tone="warning"
          value={staleCount}
          helper="Feeds cuyo LastGoodUpdate supero el SLA esperado."
          onClick={scrollToTable}
        />
      </section>

      {(issueCount > 0 || staleCount > 0) && (
        <div className="alert alert-warning alert-md mb-0 feed-message-banner" role="alert">
          <div className="alert-wrapper">
            <span>
              Atencion: hay
              {' '}
              {issueCount}
              {' '}
              feeds con issue visible y
              {' '}
              {staleCount}
              {' '}
              feeds desactualizados segun el SLA.
            </span>
          </div>
        </div>
      )}

      <Card className="feed-panel-card feed-filter-card" depth={1}>
        <div className="p-4">
          <div className="row g-3">
            <div className="col-12 col-lg-6">
              <div className="form-floating">
                <input
                  id="search"
                  type="text"
                  className="form-control"
                  placeholder="Buscar por nombre, ID o cuenta"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <label htmlFor="search">Buscar por nombre, ID o cuenta</label>
              </div>
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <div className="form-floating">
                <select
                  id="typeFilter"
                  className="form-select"
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                >
                  {typeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option === 'all' ? 'Todos los tipos de feed' : option}
                    </option>
                  ))}
                </select>
                <label htmlFor="typeFilter">Tipo de feed</label>
              </div>
            </div>
            <div className="col-12 col-md-6 col-lg-3">
              <div className="form-floating">
                <select
                  id="statusFilter"
                  className="form-select"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">Todos</option>
                  <option value="optimal">Óptimo</option>
                  <option value="outdated">Desactualizado</option>
                  <option value="no-skus">Sin Skus</option>
                </select>
                <label htmlFor="statusFilter">Status</label>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden feed-panel-card feed-table-card" depth={1}>
        <div ref={tableSectionRef} className="p-4">
          <div className="feed-table-header d-flex justify-content-between align-items-center mb-3">
            <div>
              <h2 className="h5 mb-1">Tabla principal de feeds</h2>
              <p className="small text-body-secondary mb-0">
                Replica las columnas del panel actual y suma contexto de
                monitoreo.
              </p>
            </div>
            <div className="d-flex align-items-center gap-3 flex-wrap justify-content-end">
              <div className="client-selector-field">
                <label className="small text-body-secondary d-block mb-1" htmlFor="rowsPerPage">
                  Mostrar filas
                </label>
                <select
                  id="rowsPerPage"
                  className="form-select form-select-sm"
                  value={rowsPerPage}
                  onChange={(event) => setRowsPerPage(Number(event.target.value))}
                >
                  {[10, 20, 50, 100].map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <span className="feed-results-badge">
                Mostrando {visibleRows.length} de {filteredRows.length} resultados
              </span>
            </div>
          </div>
          <div className="table-responsive feed-monitoring-table-wrapper">
            <table className="table table-striped table-hover align-middle mb-0 feed-monitoring-table">
              <thead className="small text-uppercase text-body-secondary">
                <tr>
                  <th>Id Data Source</th>
                  <th>Id cliente</th>
                  <th>Nombre</th>
                  <th>Tipo</th>
                  <th>Origen</th>
                  <th>Owner</th>
                  <th>Pais</th>
                  <th>Frec. actualizacion</th>
                  <th>LastGoodUpdate</th>
                  <th># Ofertas</th>
                  <th># Ads</th>
                  <th># Camp.</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan="13" className="text-center py-4 small text-body-secondary">
                      No hay feeds para mostrar con la configuracion actual.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => (
                    <tr key={row.id}>
                      <td className="text-nowrap">{row.id}</td>
                      <td className="text-nowrap">{row.clientId}</td>
                      <td className="feed-name-cell">
                        <div className="fw-semibold">{row.name}</div>
                        <div className="small text-body-secondary">{row.accountName}</div>
                      </td>
                      <td className="text-nowrap">{row.type}</td>
                      <td className="text-nowrap">{row.origin}</td>
                      <td className="text-nowrap">{row.owner}</td>
                      <td className="text-nowrap">{row.country}</td>
                      <td className="text-nowrap">{row.updateFrequency}</td>
                      <td className="text-nowrap">
                        <div>{formatDate(row.lastGoodUpdate)}</div>
                        <div className="small text-body-secondary">
                          hace
                          {' '}
                          {row.updateAgeHours}
                          {' '}
                          h
                        </div>
                      </td>
                      <td className="text-nowrap">{formatNumber(row.offers)}</td>
                      <td className="text-nowrap">{formatNumber(row.ads)}</td>
                      <td className="text-nowrap">{formatNumber(row.campaigns)}</td>
                      <td className="text-nowrap">
                        <StatusBadge row={row} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
  );
}

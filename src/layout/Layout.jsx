import authConfig from '../../authConfig';
import { Navbar, PillComponent } from 'groovinads-ui';
import { useDefaults } from '../contexts';
import { feedSources } from '../mock/feedSources';
import { extractClients, getProfileName } from '../services/helpers';

function formatAccountLabel(value) {
  const sanitizedValue = String(value || '').replace(/\s+\([A-Z]{2}\)$/u, '').trim();

  if (!sanitizedValue) {
    return '';
  }

  if (sanitizedValue === sanitizedValue.toUpperCase()) {
    return sanitizedValue
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  return sanitizedValue;
}

export default function Layout({ children }) {
  const {
    availableClients,
    groovinProfile,
    selectedClientId,
    setSelectedClientId,
  } = useDefaults();
  const clientOptions =
    availableClients.length > 0 ? availableClients : extractClients(groovinProfile);
  const accountNamesByClientId = new Map(
    feedSources.map((source) => [String(source.clientId), formatAccountLabel(source.accountName)]),
  );
  const userData = groovinProfile
    ? {
        auth_data: {
          email: groovinProfile.email || '',
          oauth_name: groovinProfile.oauth_name || groovinProfile.provider || '',
          oauth_picture:
            groovinProfile.oauth_picture ||
            groovinProfile.picture ||
            groovinProfile.avatar ||
            undefined,
          oauth_username: getProfileName(groovinProfile),
        },
      }
    : null;

  return (
    <div className="min-vh-100 bg-body-tertiary app-shell">
      <Navbar
        className="app-navbar"
        logoUrl="https://ui.groovinads.com/assets/groovinads-logo.svg"
        showUserMenu={Boolean(userData)}
        userData={userData || undefined}
      >
        <div className="container-fluid px-4 py-3 app-navbar-content">
          <div className="row g-3 align-items-end justify-content-end app-navbar-toolbar">
            {clientOptions.length > 0 && (
              <div className="col-12 col-lg-auto client-selector-field">
                <label className="d-block mb-1 small text-body-secondary" htmlFor="clientSelector">
                  Cliente activo
                </label>
                <select
                  id="clientSelector"
                  className="form-select form-select-sm"
                  value={selectedClientId}
                  onChange={(event) => setSelectedClientId(event.target.value)}
                >
                  <option value="">Todos los clientes</option>
                  {clientOptions.map((client) => (
                    <option key={client.id} value={client.id}>
                      {`${accountNamesByClientId.get(String(client.id)) || client.name} (${client.id})`}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="col-12 col-lg-auto">
              <div className="d-flex align-items-center gap-2 flex-wrap justify-content-lg-end">
                {authConfig.localPreviewEnabled && (
                  <PillComponent color="yellow">Preview local sin auth real</PillComponent>
                )}
                <PillComponent color="blue">Vista multicliente</PillComponent>
              </div>
            </div>
          </div>
        </div>
      </Navbar>
      <main className="container-fluid px-4 py-4 app-main-content">{children}</main>
    </div>
  );
}

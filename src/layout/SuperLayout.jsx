import { useEffect } from 'react';
import { Button, Card, PillComponent } from 'groovinads-ui';
import authConfig from '../../authConfig';
import { useDefaults, useErrorModalContext } from '../contexts';
import { authClients, authStatus } from '../services/auth.services';
import { extractClients, extractProfile, getFirstClientId } from '../services/helpers';
import { clearRefererFallback, saveRefererFallback } from '../services/url.path';
import { applyLocalDevCookie } from '../utils/devAuth';
import FullScreen from './FullScreen';
import Layout from './Layout';
import Loader from '../pages/Loader';

const redirectGuardKey = 'groovinads_auth_redirect_attempted';
const localPreviewProfile = {
  fullName: 'Local Preview User',
  email: 'local-preview@groovinads.com',
  clients: [{ id: '527' }, { id: '3092' }, { id: '6490' }],
};

function AuthErrorScreen({ message, redirectPath }) {
  const currentHost = window.location.host;

  return (
    <FullScreen>
      <Card className="auth-error-card p-4" depth={1} size="lg">
        <PillComponent className="mb-3" color="red">
          Auth error
        </PillComponent>
        <h1 className="h4 mb-3">No se pudo validar la sesion</h1>
        <p className="text-body-secondary mb-3">
          La app intento validar la sesion contra
          {' '}
          <code>/v2/auth/status</code>
          {' '}
          y no pudo completar el flujo.
        </p>
        <div className="small text-body-secondary">
          <p className="mb-2">
            {message || 'Revisa las cookies, el host local y la configuracion de auth.'}
          </p>
          <ul className="mb-0 ps-3">
            <li>
              Host actual:
              {' '}
              <code>{currentHost}</code>
            </li>
            <li>
              Revisa
              {' '}
              <code>VITE_API_BASE_URL</code>
              , la cookie de sesion
              {' '}
              <code>groovinadsAuthToken</code>
              {' '}
              y el subdominio local
              {' '}
              <code>dev.groovinads.com</code>
              .
            </li>
            <li>
              El backend real debe exponer
              {' '}
              <code>/v2/auth/status</code>
              {' '}
              y aceptar
              {' '}
              <code>withCredentials</code>
              .
            </li>
          </ul>
          {redirectPath && (
            <div className="mt-4">
              <Button onClick={() => window.location.assign(redirectPath)} variant="primary">
                Reintentar autenticacion
              </Button>
            </div>
          )}
        </div>
      </Card>
    </FullScreen>
  );
}

export default function SuperLayout({ children, redirectPath }) {
  const {
    authError,
    authReady,
    setAuthError,
    setAuthReady,
    setAvailableClients,
    setGroovinProfile,
    setSelectedClientId,
  } = useDefaults();
  const { setErrorModalDetail } = useErrorModalContext();

  useEffect(() => {
    let cancelled = false;

    function enableLocalPreview(detail = '') {
      const previewClients = extractClients(localPreviewProfile);
      const previewClientId =
        authConfig.defaultClientId ||
        getFirstClientId(localPreviewProfile) ||
        previewClients[0]?.id ||
        '';

      setGroovinProfile(localPreviewProfile);
      setAvailableClients(previewClients);
      setSelectedClientId(previewClientId);
      setAuthError('');
      setAuthReady(true);
      setErrorModalDetail(detail);
    }

    async function validateSession() {
      if (authConfig.localPreviewEnabled) {
        enableLocalPreview('Modo local habilitado: se omitio la validacion de auth.');
        clearRefererFallback();
        sessionStorage.removeItem(redirectGuardKey);
        return;
      }

      try {
        applyLocalDevCookie();

        const response = await authStatus();

        if (cancelled) {
          return;
        }

        const sessionProfile = extractProfile(
          response.payload || response.response?.data,
        );
        const profileClients = extractClients(sessionProfile);
        const firstClientId =
          getFirstClientId(sessionProfile) || authConfig.defaultClientId || profileClients[0]?.id;
        let resolvedClients = profileClients;

        try {
          const clientsResponse = await authClients(firstClientId);
          if (clientsResponse.clients.length > 0) {
            resolvedClients = clientsResponse.clients;
          }
        } catch {
          // Fall back to the client list embedded in auth/status when auth/clients is unavailable.
        }

        setGroovinProfile(sessionProfile);
        setAvailableClients(resolvedClients);
        setSelectedClientId(firstClientId);
        setAuthError('');
        setAuthReady(true);
        clearRefererFallback();
        sessionStorage.removeItem(redirectGuardKey);
      } catch (error) {
        if (cancelled) {
          return;
        }

        const detail =
          error?.response?.data?.message ||
          error?.message ||
          'Error desconocido validando auth.';

        if (authConfig.localPreviewEnabled) {
          enableLocalPreview(detail);
          return;
        }

        setErrorModalDetail(detail);
        const alreadyRedirected = sessionStorage.getItem(redirectGuardKey);

        if (!alreadyRedirected && redirectPath) {
          saveRefererFallback();
          sessionStorage.setItem(redirectGuardKey, '1');
          window.location.href = redirectPath;
          return;
        }

        setAuthError(detail);
        setAuthReady(true);
      }
    }

    validateSession();

    return () => {
      cancelled = true;
    };
  }, [
    redirectPath,
    setAuthError,
    setAuthReady,
    setAvailableClients,
    setErrorModalDetail,
    setGroovinProfile,
    setSelectedClientId,
  ]);

  if (!authReady) {
    return (
      <FullScreen>
        <Loader />
      </FullScreen>
    );
  }

  if (authError) {
    return <AuthErrorScreen message={authError} redirectPath={redirectPath} />;
  }

  return <Layout>{children}</Layout>;
}

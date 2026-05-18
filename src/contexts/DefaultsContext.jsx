import { createContext, useMemo, useState } from 'react';

export const DefaultsContext = createContext(null);

export function DefaultsProvider({ children }) {
  const [availableClients, setAvailableClients] = useState([]);
  const [groovinProfile, setGroovinProfile] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const value = useMemo(
    () => ({
      availableClients,
      authError,
      authReady,
      groovinProfile,
      isAuthenticated: Boolean(groovinProfile),
      setAvailableClients,
      selectedClientId,
      setAuthError,
      setAuthReady,
      setGroovinProfile,
      setSelectedClientId,
    }),
    [authError, authReady, availableClients, groovinProfile, selectedClientId],
  );

  return (
    <DefaultsContext.Provider value={value}>
      {children}
    </DefaultsContext.Provider>
  );
}

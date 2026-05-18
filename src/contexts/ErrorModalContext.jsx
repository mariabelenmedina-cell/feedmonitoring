import { createContext, useContext, useMemo, useState } from 'react';

const ErrorModalContext = createContext(null);

export function useErrorModalContext() {
  const context = useContext(ErrorModalContext);

  if (!context) {
    throw new Error(
      'useErrorModalContext must be used inside ErrorModalContextProvider',
    );
  }

  return context;
}

export function ErrorModalContextProvider({ children }) {
  const [errorModalDetail, setErrorModalDetail] = useState('');

  const value = useMemo(
    () => ({
      errorModalDetail,
      setErrorModalDetail,
    }),
    [errorModalDetail],
  );

  return (
    <ErrorModalContext.Provider value={value}>
      {children}
    </ErrorModalContext.Provider>
  );
}

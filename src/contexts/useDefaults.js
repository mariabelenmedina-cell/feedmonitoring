import { useContext } from 'react';
import { DefaultsContext } from './DefaultsContext';

export function useDefaults() {
  const context = useContext(DefaultsContext);

  if (!context) {
    throw new Error('useDefaults must be used inside DefaultsProvider');
  }

  return context;
}

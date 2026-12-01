import { useContext } from 'react';
import { AppDataContext, type AppDataContextValue } from './AppDataContext';

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData muss innerhalb von AppDataProvider verwendet werden.');
  return value;
}

/**
 * Database Context — handles initialization & migration
 */
import React, { createContext, useContext, useEffect, useState } from 'react';
import { runMigrations } from '@db/schema';
import { createInitialAdmin } from '@service/auth.service';

interface DbState {
  ready: boolean;
  error: string | null;
}

const DbContext = createContext<DbState>({ ready: false, error: null });

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DbState>({ ready: false, error: null });

  useEffect(() => {
    runMigrations()
      .then(() => createInitialAdmin('admin', 'admin123', 'مدير النظام'))
      .then(() => setState({ ready: true, error: null }))
      .catch(err => setState({ ready: false, error: String(err) }));
  }, []);

  return (
    <DbContext.Provider value={state}>
      {children}
    </DbContext.Provider>
  );
}

export const useDatabase = () => useContext(DbContext);

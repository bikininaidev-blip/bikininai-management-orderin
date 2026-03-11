import React, { createContext, useContext, useState } from 'react';
import { Outlet } from '../types';

interface OutletCtx {
  outlet: Outlet | null;
  setOutlet: (o: Outlet) => void;
}

const OutletContext = createContext<OutletCtx>(null!);

export function OutletProvider({ children }: { children: React.ReactNode }) {
  const [outlet, setOutlet] = useState<Outlet | null>(null);

  return (
    <OutletContext.Provider value={{ outlet, setOutlet }}>
      {children}
    </OutletContext.Provider>
  );
}

export const useOutlet = () => useContext(OutletContext);

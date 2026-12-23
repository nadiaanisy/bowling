import {
  createContext,
  ReactNode
} from 'react';
import { useInitialHook } from './hooks';

/* Creates a context for sharing values between components. */
export const Context = createContext<
  ReturnType<typeof useInitialHook> | undefined
>(undefined);

/* Provides context values to child components. */
export function Provider({ children }: { children: ReactNode }) {
  const value = useInitialHook();

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

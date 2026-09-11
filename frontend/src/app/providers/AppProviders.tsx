import type { FC, ReactNode } from 'react';
import { AuthProvider } from '../../features/auth/context/AuthContext.tsx';

export interface AppProvidersProps {
  children: ReactNode;
}

export const AppProviders: FC<AppProvidersProps> = ({ children }) => {
  return <AuthProvider>{children}</AuthProvider>;
};

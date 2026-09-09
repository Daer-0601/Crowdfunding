import type { FC, ReactNode } from 'react';

export interface AppProvidersProps {
  children: ReactNode;
}

export const AppProviders: FC<AppProvidersProps> = ({ children }) => {
  // Global providers (Theme, Auth, QueryClient, Toast, etc.) can be composed here
  return <>{children}</>;
};

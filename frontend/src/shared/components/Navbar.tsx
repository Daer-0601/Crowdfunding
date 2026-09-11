import type { FC } from 'react';
import { Header } from './layout/Header/index.ts';

export interface NavbarProps {
  currentRoute: string;
  onRouteChange: (route: string) => void;
  isAuthenticated?: boolean;
  userName?: string;
  userRoleLabel?: string;
  onLogout?: () => void;
}

export const Navbar: FC<NavbarProps> = ({
  currentRoute,
  onRouteChange,
  isAuthenticated = false,
  userName,
  userRoleLabel,
  onLogout,
}) => {
  return (
    <Header
      variant="public"
      activeItem={currentRoute}
      onNavigate={onRouteChange}
      isAuthenticated={isAuthenticated}
      userName={userName}
      userRoleLabel={userRoleLabel}
      onLogout={isAuthenticated ? onLogout : undefined}
    />
  );
};

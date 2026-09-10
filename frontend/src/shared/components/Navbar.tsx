import type { FC } from 'react';
import { Header } from './layout/Header/index.ts';

export interface NavbarProps {
  currentRoute: string;
  onRouteChange: (route: string) => void;
}

/** Compatibilidad con AppRouter: Header público. */
export const Navbar: FC<NavbarProps> = ({ currentRoute, onRouteChange }) => {
  return (
    <Header
      variant="public"
      activeItem={currentRoute}
      onNavigate={onRouteChange}
    />
  );
};

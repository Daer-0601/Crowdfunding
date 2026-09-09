import type { FC } from 'react';
import { APP_CONFIG } from '../constants/index.ts';

export interface NavbarProps {
  currentRoute: string;
  onRouteChange: (route: string) => void;
}

export const Navbar: FC<NavbarProps> = ({ currentRoute, onRouteChange }) => {
  const navLinks = [
    { id: 'home', label: 'Inicio' },
    { id: 'explore-projects', label: 'Explorar Proyectos' },
    { id: 'how-it-works', label: 'Cómo Funciona' },
    { id: 'for-creators', label: 'Para Creadores' },
    { id: 'campaigns', label: 'Campañas' },
  ];

  return (
    <header className="brotar-navbar">
      <div className="navbar-container">
        <div className="brand" onClick={() => onRouteChange('home')}>
          <span className="brand-icon">🌱</span>
          <span className="brand-name">{APP_CONFIG.name}</span>
          <span className="brand-badge">Verde</span>
        </div>

        <nav className="nav-links">
          {navLinks.map((link) => (
            <button
              key={link.id}
              className={`nav-link ${currentRoute === link.id ? 'active' : ''}`}
              onClick={() => onRouteChange(link.id)}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            className={`btn-text ${currentRoute === 'login' ? 'active' : ''}`}
            onClick={() => onRouteChange('login')}
          >
            Iniciar Sesión
          </button>
          <button
            className="btn-primary-sm"
            onClick={() => onRouteChange('register')}
          >
            Registrarse
          </button>
        </div>
      </div>
    </header>
  );
};

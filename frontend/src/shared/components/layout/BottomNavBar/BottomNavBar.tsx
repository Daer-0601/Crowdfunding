import type { FC } from 'react';
import { Home, Search, Plus, Heart, User } from 'lucide-react';
import './BottomNavBar.css';

export interface BottomNavBarProps {
  activeRoute: string;
  onRouteChange: (route: string) => void;
  isAuthenticated?: boolean;
}

export const BottomNavBar: FC<BottomNavBarProps> = ({
  activeRoute,
  onRouteChange,
  isAuthenticated = false,
}) => {
  return (
    <nav className="brotar-bottom-nav" aria-label="Navegación móvil">
      <div className="brotar-bottom-nav__inner">
        <button
          type="button"
          className={`brotar-bottom-nav__item ${activeRoute === 'home' ? 'is-active' : ''}`}
          onClick={() => onRouteChange('home')}
        >
          <Home size={20} strokeWidth={activeRoute === 'home' ? 2.5 : 2} />
          <span>Inicio</span>
        </button>

        <button
          type="button"
          className={`brotar-bottom-nav__item ${activeRoute === 'explore-projects' ? 'is-active' : ''}`}
          onClick={() => onRouteChange('explore-projects')}
        >
          <Search size={20} strokeWidth={activeRoute === 'explore-projects' ? 2.5 : 2} />
          <span>Explorar</span>
        </button>

        <div className="brotar-bottom-nav__fab-wrapper">
          <button
            type="button"
            className="brotar-bottom-nav__fab"
            onClick={() => onRouteChange(isAuthenticated ? 'creator-campaign-create' : 'login')}
            aria-label="Crear o publicar proyecto"
          >
            <Plus size={24} strokeWidth={2.6} />
          </button>
        </div>

        <button
          type="button"
          className={`brotar-bottom-nav__item ${activeRoute === 'how-it-works' || activeRoute === 'sponsor' ? 'is-active' : ''}`}
          onClick={() => onRouteChange(isAuthenticated ? 'sponsor' : 'how-it-works')}
        >
          <Heart size={20} strokeWidth={activeRoute === 'sponsor' ? 2.5 : 2} />
          <span>Impacto</span>
        </button>

        <button
          type="button"
          className={`brotar-bottom-nav__item ${activeRoute === 'profile' || activeRoute === 'organizations' || activeRoute === 'creator' || activeRoute === 'login' || activeRoute === 'register' ? 'is-active' : ''}`}
          onClick={() => onRouteChange(isAuthenticated ? 'profile' : 'login')}
        >
          <User size={20} strokeWidth={activeRoute === 'profile' || activeRoute === 'organizations' ? 2.5 : 2} />
          <span>Perfil</span>
        </button>
      </div>
    </nav>
  );
};

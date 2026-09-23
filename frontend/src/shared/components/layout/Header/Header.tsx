import './Header.css';
import { Button } from '../../ui/Button/index.ts';

export type HeaderVariant = 'public' | 'creator' | 'sponsor' | 'admin';

export interface HeaderNavItem {
  id: string;
  label: string;
  disabled?: boolean;
}

export interface HeaderProps {
  variant?: HeaderVariant;
  activeItem?: string;
  userName?: string;
  userRoleLabel?: string;
  isAuthenticated?: boolean;
  onNavigate?: (itemId: string) => void;
  onLogout?: () => void;
  onSearchSubmit?: (query: string) => void;
  className?: string;
}

const NAV_BY_VARIANT: Record<HeaderVariant, HeaderNavItem[]> = {
  public: [
    { id: 'home', label: 'Inicio' },
    { id: 'explore-projects', label: 'Explorar' },
    { id: 'how-it-works', label: 'Cómo funciona' },
    { id: 'for-creators', label: 'Para creadores' },
  ],
  creator: [
    { id: 'panel', label: 'Panel' },
    { id: 'my-projects', label: 'Mis proyectos' },
    { id: 'execution', label: 'Ejecución', disabled: true },
    { id: 'verification', label: 'Verificación' },
  ],
  sponsor: [
    { id: 'panel', label: 'Panel' },
    { id: 'my-contributions', label: 'Mis aportes' },
    { id: 'followed', label: 'Proyectos seguidos' },
    { id: 'updates', label: 'Actualizaciones' },
  ],
  admin: [
    { id: 'review', label: 'Revisión' },
    { id: 'verification', label: 'Verificación' },
    { id: 'finance', label: 'Finanzas' },
    { id: 'disputes', label: 'Disputas' },
  ],
};

const ROLE_LABEL: Record<HeaderVariant, string> = {
  public: '',
  creator: 'Creador',
  sponsor: 'Patrocinador',
  admin: 'Administración',
};

export function Header({
  variant = 'public',
  activeItem,
  userName = 'Usuario',
  userRoleLabel,
  isAuthenticated = false,
  onNavigate,
  onLogout,
  onSearchSubmit,
  className = '',
}: HeaderProps) {
  const items = NAV_BY_VARIANT[variant];
  const roleLabel = userRoleLabel ?? ROLE_LABEL[variant];
  const isPublic = variant === 'public';
  const isAdmin = variant === 'admin';

  const handleNav = (id: string) => {
    onNavigate?.(id);
  };

  return (
    <header
      className={[
        'brotar-header',
        `brotar-header--${variant}`,
        isAdmin ? 'brotar-header--admin' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="brotar-header__inner">
        <button
          type="button"
          className="brotar-header__brand"
          onClick={() => handleNav(isPublic ? 'home' : 'panel')}
          aria-label="Brotar inicio"
        >
          <span className="brotar-header__logo" aria-hidden="true">
            B
          </span>
          <span className="brotar-header__brand-name">Brotar</span>
        </button>

        <nav className="brotar-header__nav" aria-label="Navegación principal">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`brotar-header__link ${activeItem === item.id ? 'is-active' : ''} ${item.disabled ? 'is-disabled' : ''}`}
              onClick={() => {
                if (!item.disabled) {
                  handleNav(item.id);
                }
              }}
              disabled={item.disabled}
              title={item.disabled ? 'Próximamente' : undefined}
              aria-disabled={item.disabled || undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="brotar-header__actions">
          {isPublic && !isAuthenticated ? (
            <>
              <form
                className="brotar-header__search"
                onSubmit={(event) => {
                  event.preventDefault();
                  const formData = new FormData(event.currentTarget);
                  const query = String(formData.get('q') ?? '');
                  onSearchSubmit?.(query);
                }}
              >
                <label className="visually-hidden" htmlFor="brotar-header-search">
                  Buscar proyectos
                </label>
                <input
                  id="brotar-header-search"
                  name="q"
                  type="search"
                  placeholder="Buscar proyectos..."
                  className="brotar-header__search-input"
                />
              </form>
              <Button variant="tertiary" onClick={() => handleNav('login')}>
                Iniciar sesión
              </Button>
              <Button variant="primary" onClick={() => handleNav('register')}>
                Crear cuenta
              </Button>
            </>
          ) : (
            <>
              {!isPublic ? (
                <button
                  type="button"
                  className="brotar-header__bell"
                  aria-label="Notificaciones"
                >
                  <span aria-hidden="true">🔔</span>
                </button>
              ) : null}
              <div className="brotar-header__user">
                <span className="brotar-header__avatar" aria-hidden="true">
                  {userName.charAt(0).toUpperCase()}
                </span>
                <div className="brotar-header__user-meta">
                  <span className="brotar-header__user-name">{userName}</span>
                  {roleLabel ? (
                    <span className="brotar-header__user-role">{roleLabel}</span>
                  ) : null}
                </div>
              </div>
              {onLogout ? (
                <Button variant="tertiary" onClick={onLogout}>
                  Cerrar sesión
                </Button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </header>
  );
}

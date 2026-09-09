import type { FC } from 'react';
import { APP_CONFIG } from '../constants/index.ts';

export const Footer: FC = () => {
  return (
    <footer className="brotar-footer">
      <div className="footer-container">
        <div className="footer-brand">
          <div className="brand-header">
            <span className="brand-icon">🌱</span>
            <span className="brand-name">{APP_CONFIG.name}</span>
          </div>
          <p className="footer-tagline">{APP_CONFIG.tagline}</p>
        </div>
        <div className="footer-copyright">
          <p>© {new Date().getFullYear()} Brotar - Plataforma de Crowdfunding Verde. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  );
};

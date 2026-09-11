import type { FC } from 'react';
import { Sprout } from 'lucide-react';
import { Card, Button } from '../../../shared/index.ts';

export interface HomePageProps {
  onNavigate?: (route: string) => void;
}

export const HomePage: FC<HomePageProps> = ({ onNavigate }) => {
  return (
    <div className="feature-page home-page">
      <section className="hero-section">
        <div className="hero-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Sprout size={16} />
          <span>Financiando el cambio ambiental</span>
        </div>
        <h1 className="hero-title">
          Impulsa proyectos que hacen <span className="highlight-green">brotar</span> un futuro sostenible
        </h1>
        <p className="hero-description">
          Conectamos a creadores ecológicos, patrocinadores comprometidos y ciudadanos que quieren transformar su entorno a través del crowdfunding verde.
        </p>
        <div className="hero-actions">
          <Button size="lg" onClick={() => onNavigate?.('explore-projects')}>
            Explorar Proyectos
          </Button>
          <Button size="lg" variant="outline" onClick={() => onNavigate?.('for-creators')}>
            Iniciar una Campaña
          </Button>
        </div>
      </section>

      <section className="stats-section">
        <div className="stats-grid">
          <Card padding="md" variant="flat" className="stat-card">
            <span className="stat-number">+120</span>
            <span className="stat-label">Proyectos Financiados</span>
          </Card>
          <Card padding="md" variant="flat" className="stat-card">
            <span className="stat-number">€1.4M</span>
            <span className="stat-label">Recaudación Ecológica</span>
          </Card>
          <Card padding="md" variant="flat" className="stat-card">
            <span className="stat-number">45K+</span>
            <span className="stat-label">Árboles Plantados</span>
          </Card>
          <Card padding="md" variant="flat" className="stat-card">
            <span className="stat-number">15K+</span>
            <span className="stat-label">Patrocinadores Activos</span>
          </Card>
        </div>
      </section>
    </div>
  );
};

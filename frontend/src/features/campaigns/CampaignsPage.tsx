import type { FC } from 'react';
import { Card, Button } from '../../shared/index.ts';

export const CampaignsPage: FC = () => {
  return (
    <div className="feature-page campaigns-page">
      <div className="page-header">
        <h1 className="page-title">Campañas Ecológicas Destacadas</h1>
        <p className="page-subtitle">Explora convocatorias especiales y programas de coinversión verde.</p>
      </div>

      <div className="campaigns-grid">
        <Card padding="lg" className="campaign-card featured">
          <div className="campaign-tag">🏆 Convocatoria 2026</div>
          <h3>Fondo Semilla: Transición Hídrica y Agroecología</h3>
          <p>
            Programa de coinversión donde por cada euro aportado por la ciudadanía, fondos europeos igualan la donación 1:1.
          </p>
          <div className="campaign-meta">
            <span>Presupuesto: <strong>€250.000</strong></span>
            <span>Cierre: <strong>30 Nov 2026</strong></span>
          </div>
          <Button size="md" variant="primary">Ver Bases de la Campaña</Button>
        </Card>

        <Card padding="lg" className="campaign-card">
          <div className="campaign-tag">🌲 Reforestación Urbana</div>
          <h3>Pulmones Verdes para Nuestras Ciudades</h3>
          <p>Iniciativa de microbosques urbanos con método Miyawaki en 10 municipios metropolitanos.</p>
          <div className="campaign-meta">
            <span>Presupuesto: <strong>€100.000</strong></span>
            <span>Cierre: <strong>15 Dic 2026</strong></span>
          </div>
          <Button size="md" variant="secondary">Participar</Button>
        </Card>
      </div>
    </div>
  );
};

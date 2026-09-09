import type { FC } from 'react';
import { Card, Button, formatCurrency } from '../../../shared/index.ts';

export interface ProjectDetailPageProps {
  projectId?: string;
  onBack?: () => void;
  onSponsor?: (projectId: string) => void;
}

export const ProjectDetailPage: FC<ProjectDetailPageProps> = ({
  projectId = '1',
  onBack,
  onSponsor,
}) => {
  return (
    <div className="feature-page project-detail-page">
      <div className="back-link">
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← Volver a Explorar
        </Button>
      </div>

      <div className="detail-layout">
        <div className="detail-main">
          <div className="detail-banner">🌲</div>
          <h1 className="detail-title">Reforestación Bosque Nativo Sierra Verde</h1>
          <p className="detail-meta">📍 Guadarrama, España · Categoría: Reforestación · Creador: Asociación Bosque Vivo</p>
          <div className="detail-content">
            <h3>Acerca del Proyecto</h3>
            <p>
              Este proyecto tiene como meta restaurar 20 hectáreas de monte degradado con más de 5.000 especies autóctonas (robles, encinas, quejigos y arbustos melíferos). Nuestro plan incluye mantenimiento hídrico durante los primeros 3 años con sistemas de retención orgánica.
            </p>
            <h3>Impacto Ambiental Estimado</h3>
            <ul>
              <li>🌿 Captura de 120 toneladas de CO2 al año tras su madurez.</li>
              <li>💧 Reducción de la erosión del suelo en un 70%.</li>
              <li>🐝 Creación de hábitat seguro para más de 40 especies de aves y polinizadores.</li>
            </ul>
          </div>
        </div>

        <div className="detail-sidebar">
          <Card padding="lg" className="sponsor-box">
            <div className="sponsor-amount">
              <span className="big-number">{formatCurrency(18500)}</span>
              <span className="target-text">recaudados de {formatCurrency(25000)}</span>
            </div>
            <div className="sponsor-stats">
              <div>
                <strong>142</strong>
                <span>Patrocinadores</span>
              </div>
              <div>
                <strong>12</strong>
                <span>Días restantes</span>
              </div>
            </div>
            <Button size="lg" fullWidth onClick={() => onSponsor?.(projectId)}>
              Apoyar este Proyecto
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};

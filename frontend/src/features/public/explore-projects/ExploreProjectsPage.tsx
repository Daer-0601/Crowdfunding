import type { FC } from 'react';
import { Card, Button, formatCurrency, formatPercentage } from '../../../shared/index.ts';

export interface ExploreProjectsPageProps {
  onSelectProject?: (projectId: string) => void;
}

interface MockProject {
  id: string;
  title: string;
  category: string;
  location: string;
  currentAmount: number;
  targetAmount: number;
  backersCount: number;
  daysRemaining: number;
  description: string;
  imageIcon: string;
}

const SAMPLE_PROJECTS: MockProject[] = [
  {
    id: '1',
    title: 'Reforestación Bosque Nativo Sierra Verde',
    category: 'Reforestación',
    location: 'Guadarrama, España',
    currentAmount: 18500,
    targetAmount: 25000,
    backersCount: 142,
    daysRemaining: 12,
    description: 'Plantación de 5,000 especies autóctonas para recuperar el ecosistema hídrico.',
    imageIcon: '🌲',
  },
  {
    id: '2',
    title: 'Micro-Red Solar Comunitaria Rural',
    category: 'Energía Renovable',
    location: 'Navarra, España',
    currentAmount: 32000,
    targetAmount: 30000,
    backersCount: 215,
    daysRemaining: 5,
    description: 'Instalación de paneles solares fotovoltaicos para 45 familias sin acceso a red.',
    imageIcon: '☀️',
  },
  {
    id: '3',
    title: 'Santuario de Polinizadores y Abejas Silvestres',
    category: 'Conservación',
    location: 'Andalucía, España',
    currentAmount: 8400,
    targetAmount: 12000,
    backersCount: 98,
    daysRemaining: 21,
    description: 'Corredor biológico floral para frenar la pérdida de abejas y polinizadores clave.',
    imageIcon: '🐝',
  },
];

export const ExploreProjectsPage: FC<ExploreProjectsPageProps> = ({ onSelectProject }) => {
  return (
    <div className="feature-page explore-page">
      <div className="page-header">
        <h1 className="page-title">Explorar Proyectos Verdes</h1>
        <p className="page-subtitle">
          Descubre iniciativas ecológicas activas y apóyalas directamente.
        </p>
      </div>

      <div className="projects-grid">
        {SAMPLE_PROJECTS.map((project) => {
          const percentage = formatPercentage(project.currentAmount, project.targetAmount);
          return (
            <Card key={project.id} className="project-card" padding="lg">
              <div className="project-icon-banner">{project.imageIcon}</div>
              <div className="project-category-badge">{project.category}</div>
              <h3 className="project-title">{project.title}</h3>
              <p className="project-desc">{project.description}</p>
              
              <div className="project-progress-container">
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${percentage}%` }} />
                </div>
                <div className="progress-metrics">
                  <span className="metric-current">{formatCurrency(project.currentAmount)}</span>
                  <span className="metric-percentage">{percentage}%</span>
                </div>
              </div>

              <div className="project-footer">
                <span className="backers-count">👥 {project.backersCount} patrocinadores</span>
                <Button size="sm" variant="secondary" onClick={() => onSelectProject?.(project.id)}>
                  Ver Detalles
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

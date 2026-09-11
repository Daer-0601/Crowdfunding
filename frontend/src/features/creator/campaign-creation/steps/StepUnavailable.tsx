import { Button } from '../../../../shared/index.ts';
import { CampaignCreationNav } from '../components/CampaignCreationNav.tsx';
import { CampaignStepProgress } from '../components/CampaignStepProgress.tsx';
import './StepGeneralInfo.css';
import './StepUnavailable.css';

export interface StepUnavailableProps {
  onNext: () => void;
  onPrevious: () => void;
}

export function StepUnavailable({ onNext, onPrevious }: StepUnavailableProps) {
  return (
    <section className="step-general-info">
      <CampaignStepProgress step={4} />

      <div className="step-general-info__layout">
        <CampaignCreationNav currentStep={4} />

        <div className="step-general-info__content">
          <header className="step-general-info__header">
            <h1>Plan y presupuesto</h1>
            <p>Este paso está pendiente.</p>
          </header>

          <p className="step-unavailable__note">
            El modelo actual de Campaign no tiene campos persistentes para plan o presupuesto.
            Puedes continuar al financiamiento sin registrar datos aquí.
          </p>

          <div className="step-general-info__actions">
            <Button variant="tertiary" onClick={onPrevious}>
              Atrás
            </Button>
            <div className="step-general-info__actions-right">
              <Button variant="secondary" disabled>
                Guardar progreso
              </Button>
              <Button variant="primary" onClick={onNext}>
                Siguiente
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

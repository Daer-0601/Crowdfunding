import { Button } from '../../../../shared/index.ts';
import { CampaignCreationNav } from '../components/CampaignCreationNav.tsx';
import { CampaignStepProgress } from '../components/CampaignStepProgress.tsx';
import { WIZARD_NAV_ITEMS, type WizardStep } from '../types.ts';
import './StepGeneralInfo.css';
import './StepUnavailable.css';

export interface StepUnavailableProps {
  step: Extract<WizardStep, 3 | 4>;
  onNext: () => void;
  onPrevious: () => void;
}

export function StepUnavailable({ step, onNext, onPrevious }: StepUnavailableProps) {
  const item = WIZARD_NAV_ITEMS.find((entry) => entry.step === step);

  return (
    <section className="step-general-info">
      <CampaignStepProgress step={step} />

      <div className="step-general-info__layout">
        <CampaignCreationNav currentStep={step} />

        <div className="step-general-info__content">
          <header className="step-general-info__header">
            <h1>{item?.label ?? 'Paso pendiente'}</h1>
            <p>Este paso se implementará en una entrega posterior.</p>
          </header>

          <p className="step-unavailable__note">
            Puedes continuar para definir el financiamiento. Los datos de este paso no se
            solicitan todavía.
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

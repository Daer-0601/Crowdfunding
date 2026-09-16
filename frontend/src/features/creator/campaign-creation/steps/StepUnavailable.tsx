import { Button } from '../../../../shared/index.ts';
import { CampaignCreationNav } from '../components/CampaignCreationNav.tsx';
import { CampaignStepProgress } from '../components/CampaignStepProgress.tsx';
import './StepGeneralInfo.css';
import './StepUnavailable.css';

export interface StepUnavailableProps {
  step: 4 | 6;
  title: string;
  message: string;
  onNext: () => void;
  onPrevious: () => void;
}

export function StepUnavailable({
  step,
  title,
  message,
  onNext,
  onPrevious,
}: StepUnavailableProps) {
  return (
    <section className="step-general-info">
      <CampaignStepProgress step={step} />

      <div className="step-general-info__layout">
        <CampaignCreationNav currentStep={step} />

        <div className="step-general-info__content">
          <header className="step-general-info__header">
            <h1>{title}</h1>
            <p>No disponible en este MVP</p>
          </header>

          <p className="step-unavailable__note">{message}</p>

          <div className="step-general-info__actions">
            <Button variant="tertiary" onClick={onPrevious}>
              Atrás
            </Button>
            <div className="step-general-info__actions-right">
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

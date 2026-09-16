import { Button } from '../../../../shared/index.ts';
import { CampaignCreationNav } from '../components/CampaignCreationNav.tsx';
import { CampaignStepProgress } from '../components/CampaignStepProgress.tsx';
import './StepGeneralInfo.css';

export interface StepKycStatusProps {
  kycStatus?: string | null;
  onPrevious: () => void;
  onNext: () => void;
}

export function StepKycStatus({ kycStatus, onPrevious, onNext }: StepKycStatusProps) {
  return (
    <section className="step-general-info">
      <CampaignStepProgress step={7} />

      <div className="step-general-info__layout">
        <CampaignCreationNav currentStep={7} />

        <div className="step-general-info__content">
          <header className="step-general-info__header">
            <h1>Verificación</h1>
            <p>Se usa el estado KYC real de tu cuenta. No se inventan datos de campaña.</p>
          </header>

          <p className="meta-text">Estado KYC: {kycStatus ?? 'pendiente / desconocido'}</p>
          <p className="meta-text">
            Completa la verificación desde el panel si aún no está verificada.
          </p>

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

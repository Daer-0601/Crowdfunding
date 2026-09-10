import type { ChangeEvent } from 'react';
import { Button, Input } from '../../../../shared/index.ts';
import { CampaignCreationNav } from '../components/CampaignCreationNav.tsx';
import { CampaignStepProgress } from '../components/CampaignStepProgress.tsx';
import { CoverImageField } from '../components/CoverImageField.tsx';
import {
  CAMPAIGN_CATEGORY_OPTIONS,
  SHORT_SUMMARY_MAX_LENGTH,
  type CampaignCategoryValue,
  type CampaignCreationDraft,
} from '../types.ts';
import { canProceedStep2 } from '../state.ts';
import './StepGeneralInfo.css';

export interface StepGeneralInfoProps {
  draft: CampaignCreationDraft;
  onChange: (patch: Partial<CampaignCreationDraft>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function StepGeneralInfo({
  draft,
  onChange,
  onNext,
  onPrevious,
}: StepGeneralInfoProps) {
  const summaryLength = draft.shortSummary.length;
  const canContinue = canProceedStep2(draft);

  return (
    <section className="step-general-info">
      <CampaignStepProgress step={2} />

      <div className="step-general-info__layout">
        <CampaignCreationNav currentStep={2} />

        <div className="step-general-info__content">
          <header className="step-general-info__header">
            <h1>Información general</h1>
            <p>Completa la información básica de tu campaña.</p>
          </header>

          <div className="step-general-info__form">
            <Input
              label="Nombre del proyecto"
              name="title"
              required
              value={draft.title}
              placeholder="Nombre del proyecto"
              onChange={(event: ChangeEvent<HTMLInputElement>) => onChange({ title: event.target.value })}
            />

            <div className="step-general-info__field">
              <label className="step-general-info__label" htmlFor="campaign-category">
                Categoría <span aria-hidden="true">*</span>
              </label>
              <select
                id="campaign-category"
                name="category"
                required
                className="step-general-info__select"
                value={draft.category ?? ''}
                onChange={(event) => {
                  const value = event.target.value as CampaignCategoryValue | '';
                  onChange({ category: value === '' ? null : value });
                }}
              >
                <option value="">Selecciona una categoría</option>
                {CAMPAIGN_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Ubicación"
              name="location"
              required
              value={draft.location}
              placeholder="Ciudad, país"
              onChange={(event: ChangeEvent<HTMLInputElement>) => onChange({ location: event.target.value })}
            />

            <div className="step-general-info__field">
              <label className="step-general-info__label" htmlFor="campaign-summary">
                Resumen corto <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="campaign-summary"
                name="shortSummary"
                required
                maxLength={SHORT_SUMMARY_MAX_LENGTH}
                rows={4}
                className="step-general-info__textarea"
                value={draft.shortSummary}
                placeholder="Resumen breve del proyecto"
                onChange={(event) => onChange({ shortSummary: event.target.value })}
              />
              <p className="step-general-info__counter">
                {summaryLength}/{SHORT_SUMMARY_MAX_LENGTH}
              </p>
            </div>

            <CoverImageField
              file={draft.coverImage}
              onChange={(file) => onChange({ coverImage: file })}
            />
          </div>

          <div className="step-general-info__actions">
            <Button variant="tertiary" onClick={onPrevious}>
              Atrás
            </Button>
            <div className="step-general-info__actions-right">
              <Button variant="secondary" disabled>
                Guardar progreso
              </Button>
              <Button
                variant="primary"
                onClick={onNext}
                disabled
                title="Los pasos 3 a 8 se habilitarán en una siguiente entrega"
              >
                Siguiente
              </Button>
            </div>
          </div>
          {canContinue ? (
            <p className="step-general-info__ready">Los siguientes pasos aún no están disponibles.</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

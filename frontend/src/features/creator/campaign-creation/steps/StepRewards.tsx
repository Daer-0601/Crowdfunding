import type { ChangeEvent } from 'react';
import { Button, Input } from '../../../../shared/index.ts';
import { CampaignCreationNav } from '../components/CampaignCreationNav.tsx';
import { CampaignStepProgress } from '../components/CampaignStepProgress.tsx';
import { useItemEditor } from '../hooks/useItemEditor.ts';
import {
  EMPTY_REWARD_FORM,
  createLocalId,
  formatBob,
  formatIsoDate,
  formatRewardQuantity,
  todayIsoDate,
  validateReward,
  type RewardQuantityMode,
} from '../planningValidation.ts';
import {
  CAMPAIGN_TYPE_OPTIONS,
  type CampaignPlanningDraft,
  type CampaignReward,
  type CampaignTypeValue,
} from '../types.ts';
import '../components/WizardPanel.css';

export interface StepRewardsProps {
  campaignType: CampaignTypeValue | null;
  rewards: CampaignPlanningDraft['rewards'];
  onChange: (patch: Partial<CampaignPlanningDraft>) => void;
  onChangeCampaignType: () => void;
  onNext: () => void;
  onPrevious: () => void;
}

const QUANTITY_MODE_OPTIONS: ReadonlyArray<{ value: RewardQuantityMode; label: string }> = [
  { value: 'limited', label: 'Cupos limitados' },
  { value: 'unlimited', label: 'Cupos ilimitados' },
];

function typeLabel(type: CampaignTypeValue | null): string {
  return CAMPAIGN_TYPE_OPTIONS.find((option) => option.value === type)?.title ?? 'sin definir';
}

export function StepRewards({
  campaignType,
  rewards,
  onChange,
  onChangeCampaignType,
  onNext,
  onPrevious,
}: StepRewardsProps) {
  const editor = useItemEditor(EMPTY_REWARD_FORM, validateReward);
  const appliesToCampaign = campaignType === 'reward';

  const saveReward = () => {
    editor.submit((values, editingId) => {
      const reward: CampaignReward = {
        id: editingId ?? createLocalId(),
        title: values.title.trim(),
        description: values.description.trim(),
        minimumContribution: Number(values.minimumContribution),
        availableQuantity:
          values.quantityMode === 'unlimited' ? null : Number(values.availableQuantity),
        estimatedDelivery: values.estimatedDelivery,
      };
      onChange({
        rewards: editingId
          ? rewards.map((item) => (item.id === editingId ? reward : item))
          : [...rewards, reward],
      });
    });
  };

  const removeReward = (id: string) => {
    if (editor.editingId === id) {
      editor.reset();
    }
    onChange({ rewards: rewards.filter((item) => item.id !== id) });
  };

  const changeQuantityMode = (mode: RewardQuantityMode) => {
    editor.setField('quantityMode', mode);
    if (mode === 'unlimited') {
      editor.setField('availableQuantity', '');
    }
  };

  const descriptionError = editor.errors.description;

  return (
    <section className="wizard-wide">
      <CampaignStepProgress step={6} />

      <div className="wizard-wide__layout">
        <CampaignCreationNav currentStep={6} />

        <div className="wizard-wide__content">
          <header className="wizard-wide__header">
            <h1>Recompensas</h1>
            <p>Configura los incentivos para quienes apoyen tu campaña.</p>
          </header>

          {!appliesToCampaign ? (
            <div className="wizard-notice">
              <p>
                Las recompensas aplican a campañas de tipo <strong>Recompensa</strong>. Tu campaña
                es de tipo <strong>{typeLabel(campaignType)}</strong>, por lo que puedes continuar
                sin configurar este paso.
              </p>
              {rewards.length > 0 ? (
                <p>
                  Tienes {rewards.length}{' '}
                  {rewards.length === 1 ? 'recompensa registrada' : 'recompensas registradas'} que
                  se mostrarán de nuevo si eliges el tipo Recompensa.
                </p>
              ) : null}
              <div className="wizard-notice__actions">
                <Button variant="secondary" onClick={onChangeCampaignType}>
                  Cambiar tipo de campaña
                </Button>
              </div>
            </div>
          ) : (
            <div className="wizard-wide__grid">
              <section className="wizard-panel" aria-labelledby="reward-form-title">
                <div className="wizard-panel__head">
                  <h2 className="wizard-panel__title" id="reward-form-title">
                    {editor.editingId ? 'Editar recompensa' : 'Agregar nueva recompensa'}
                  </h2>
                </div>

                <div className="wizard-form">
                  <Input
                    label="Título de la recompensa"
                    name="reward-title"
                    required
                    maxLength={120}
                    value={editor.values.title}
                    placeholder="Qué recibirá el patrocinador"
                    error={editor.errors.title}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      editor.setField('title', event.target.value)
                    }
                  />
                  <div className="wizard-field">
                    <label className="wizard-field__label" htmlFor="reward-description">
                      Descripción
                      <span className="wizard-field__required" aria-hidden="true">
                        {' '}
                        *
                      </span>
                    </label>
                    <textarea
                      id="reward-description"
                      className={`wizard-textarea ${descriptionError ? 'wizard-textarea--error' : ''}`}
                      rows={3}
                      maxLength={500}
                      required
                      value={editor.values.description}
                      placeholder="Detalla qué incluye la recompensa"
                      aria-invalid={descriptionError ? true : undefined}
                      aria-describedby={descriptionError ? 'reward-description-error' : undefined}
                      onChange={(event) => editor.setField('description', event.target.value)}
                    />
                    {descriptionError ? (
                      <p id="reward-description-error" className="wizard-field__error" role="alert">
                        {descriptionError}
                      </p>
                    ) : null}
                  </div>
                  <div className="wizard-form__row">
                    <Input
                      label="Aporte mínimo (Bs.)"
                      name="reward-minimum"
                      type="number"
                      required
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      value={editor.values.minimumContribution}
                      placeholder="0"
                      error={editor.errors.minimumContribution}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        editor.setField('minimumContribution', event.target.value)
                      }
                    />
                    <Input
                      label="Fecha estimada de entrega"
                      name="reward-delivery"
                      type="date"
                      required
                      min={todayIsoDate()}
                      value={editor.values.estimatedDelivery}
                      error={editor.errors.estimatedDelivery}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        editor.setField('estimatedDelivery', event.target.value)
                      }
                    />
                  </div>
                  <fieldset className="wizard-choice">
                    <legend className="wizard-field__label">Disponibilidad</legend>
                    <div className="wizard-choice__options">
                      {QUANTITY_MODE_OPTIONS.map((option) => (
                        <label key={option.value} className="wizard-choice__option">
                          <input
                            type="radio"
                            name="reward-quantity-mode"
                            value={option.value}
                            checked={editor.values.quantityMode === option.value}
                            onChange={() => changeQuantityMode(option.value)}
                          />
                          <span>{option.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {editor.values.quantityMode === 'limited' ? (
                    <Input
                      label="Cantidad de cupos"
                      name="reward-quantity"
                      type="number"
                      required
                      min={1}
                      step="1"
                      inputMode="numeric"
                      value={editor.values.availableQuantity}
                      placeholder="0"
                      error={editor.errors.availableQuantity}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        editor.setField('availableQuantity', event.target.value)
                      }
                    />
                  ) : (
                    <p className="wizard-note">
                      Esta recompensa no tendrá un número máximo de cupos.
                    </p>
                  )}
                  <div className="wizard-form__actions">
                    {editor.editingId ? (
                      <Button variant="tertiary" onClick={editor.reset}>
                        Cancelar
                      </Button>
                    ) : null}
                    <Button variant="secondary" onClick={saveReward}>
                      {editor.editingId ? 'Guardar cambios' : 'Añadir recompensa'}
                    </Button>
                  </div>
                </div>
              </section>

              <section className="wizard-panel" aria-labelledby="reward-list-title">
                <div className="wizard-panel__head">
                  <h2 className="wizard-panel__title" id="reward-list-title">
                    Recompensas creadas
                  </h2>
                  <span className="wizard-panel__count">{rewards.length}</span>
                </div>

                {rewards.length === 0 ? (
                  <p className="wizard-panel__empty">
                    Aún no agregaste recompensas. Las que crees aparecerán aquí.
                  </p>
                ) : (
                  <ul className="wizard-list">
                    {rewards.map((reward) => (
                      <li
                        key={reward.id}
                        className={`wizard-item ${editor.editingId === reward.id ? 'is-editing' : ''}`}
                      >
                        <div className="wizard-item__head">
                          <p className="wizard-item__title">{reward.title}</p>
                          <span className="wizard-chip">
                            {formatBob(reward.minimumContribution)}
                          </span>
                        </div>
                        <p className="wizard-item__desc">{reward.description}</p>
                        <div className="wizard-item__meta">
                          <div>
                            <span className="wizard-item__meta-label">Cupos</span>
                            <span className="wizard-item__meta-value">
                              {formatRewardQuantity(reward.availableQuantity)}
                            </span>
                          </div>
                          <div>
                            <span className="wizard-item__meta-label">Entrega estimada</span>
                            <span className="wizard-item__meta-value">
                              {formatIsoDate(reward.estimatedDelivery)}
                            </span>
                          </div>
                        </div>
                        <div className="wizard-item__actions">
                          <button
                            type="button"
                            className="wizard-link-btn"
                            onClick={() =>
                              editor.startEdit(reward.id, {
                                title: reward.title,
                                description: reward.description,
                                minimumContribution: String(reward.minimumContribution),
                                quantityMode:
                                  reward.availableQuantity === null ? 'unlimited' : 'limited',
                                availableQuantity:
                                  reward.availableQuantity === null
                                    ? ''
                                    : String(reward.availableQuantity),
                                estimatedDelivery: reward.estimatedDelivery,
                              })
                            }
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="wizard-link-btn wizard-link-btn--danger"
                            onClick={() => removeReward(reward.id)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {appliesToCampaign ? (
            <p className="wizard-note">
              Las recompensas se conservan mientras completas el asistente. Todavía no se guardan
              con el borrador de la campaña.
            </p>
          ) : null}

          <div className="wizard-wide__actions">
            <Button variant="tertiary" onClick={onPrevious}>
              Atrás
            </Button>
            <div className="wizard-wide__actions-right">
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

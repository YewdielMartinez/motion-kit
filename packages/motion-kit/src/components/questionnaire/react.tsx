'use client';
import { useRef, useState, type FormHTMLAttributes, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createQuestionnaire, type QuestionnaireAnswers, type QuestionnaireInstance, type QuestionnaireLabels } from './engine';

export type QuestionType = 'text' | 'textarea' | 'single' | 'multiple';

export interface QuestionOption {
  value: string;
  label: string;
}

export interface Question {
  /** Field name and answer key. */
  id: string;
  label: string;
  type: QuestionType;
  options?: Array<string | QuestionOption>;
  required?: boolean;
  description?: string;
  placeholder?: string;
}

export interface QuestionnaireProps extends Omit<FormHTMLAttributes<HTMLFormElement>, 'onChange' | 'children'> {
  questions: Question[];
  /** Answers the fields start with. */
  defaultAnswers?: QuestionnaireAnswers;
  labels?: QuestionnaireLabels & { next?: string; prev?: string; finish?: string; restart?: string; step?: (index: number, count: number) => ReactNode };
  onChange?: (index: number, answers: QuestionnaireAnswers) => void;
  onComplete?: (answers: QuestionnaireAnswers) => void;
  /** Shown after the last step; a function receives the answers. */
  complete?: ReactNode | ((answers: QuestionnaireAnswers) => ReactNode);
  instanceRef?: { current: QuestionnaireInstance | null };
}

const optionOf = (option: string | QuestionOption): QuestionOption => (typeof option === 'string' ? { value: option, label: option } : option);

/**
 * <Questionnaire questions={[{ id: 'name', label: 'Nombre', type: 'text', required: true }, …]} onComplete={save} />.
 * Fields are native and uncontrolled, so answers survive steps and rerenders; the app owns persistence.
 */
export function Questionnaire({ questions, defaultAnswers = {}, labels = {}, onChange, onComplete, complete, instanceRef, className, ...props }: QuestionnaireProps) {
  const ref = useRef<HTMLFormElement>(null);
  const [answers, setAnswers] = useState<QuestionnaireAnswers | null>(null);
  const change = useLatest(onChange);
  const completed = useLatest(onComplete);
  const key = JSON.stringify(questions.map(({ id, type, required, options }) => [id, type, required, options]));
  const { required, choice } = labels;
  useIsomorphicLayoutEffect(() => {
    const created = createQuestionnaire(ref.current, {
      labels: { required, choice },
      onChange: (index, current) => change.current?.(index, current),
      onComplete: (current) => {
        setAnswers(current);
        completed.current?.(current);
      },
    });
    if (instanceRef) instanceRef.current = created;
    return () => {
      created.destroy();
      if (instanceRef) instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, required, choice]);
  const count = questions.length;
  const defaults = (id: string) => defaultAnswers[id];
  return (
    <form {...props} ref={ref} noValidate className={['mk-questionnaire', className].filter(Boolean).join(' ')} onReset={() => setAnswers(null)}>
      <div data-mk-question-progress="" aria-hidden="true">
        <span data-mk-question-bar="" />
      </div>
      {questions.map((question, i) => {
        const titleId = `${question.id}-title`;
        const describedBy = question.description ? `${question.id}-description` : undefined;
        const value = defaults(question.id);
        return (
          <section key={question.id} data-mk-question="" data-mk-step="" hidden={i !== 0} aria-labelledby={titleId}>
            <p data-mk-question-step="">{labels.step ? labels.step(i, count) : `Pregunta ${i + 1} de ${count}`}</p>
            <h3 id={titleId} data-mk-step-title="" data-mk-flow-item="">
              {question.label}
              {question.required ? <span data-mk-question-required="" aria-hidden="true"> *</span> : null}
            </h3>
            {question.description && (
              <p id={describedBy} data-mk-question-description="" data-mk-flow-item="">
                {question.description}
              </p>
            )}
            <div data-mk-question-field="" data-mk-flow-item="">
              {question.type === 'text' && (
                <input name={question.id} type="text" required={question.required} aria-labelledby={titleId} aria-describedby={describedBy} placeholder={question.placeholder} defaultValue={typeof value === 'string' ? value : ''} />
              )}
              {question.type === 'textarea' && (
                <textarea name={question.id} rows={4} required={question.required} aria-labelledby={titleId} aria-describedby={describedBy} placeholder={question.placeholder} defaultValue={typeof value === 'string' ? value : ''} />
              )}
              {(question.type === 'single' || question.type === 'multiple') && (
                <div role={question.type === 'single' ? 'radiogroup' : 'group'} aria-labelledby={titleId} aria-describedby={describedBy} data-mk-question-options="">
                  {(question.options ?? []).map(optionOf).map((option) => (
                    <label key={option.value} data-mk-question-option="">
                      <input
                        type={question.type === 'single' ? 'radio' : 'checkbox'}
                        name={question.id}
                        value={option.value}
                        required={question.required}
                        defaultChecked={Array.isArray(value) ? value.includes(option.value) : value === option.value}
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <div data-mk-question-actions="" data-mk-flow-item="">
              {i > 0 && (
                <button type="button" className="mk-button mk-button--text" data-mk-question-prev="">
                  {labels.prev ?? 'Anterior'}
                </button>
              )}
              {i < count - 1 ? (
                <button type="button" className="mk-button" data-mk-question-next="">
                  {labels.next ?? 'Siguiente'}
                </button>
              ) : (
                <button type="submit" className="mk-button">
                  {labels.finish ?? 'Finalizar'}
                </button>
              )}
            </div>
          </section>
        );
      })}
      <p data-mk-question-error="" role="alert" />
      <div data-mk-question-complete="" hidden>
        {answers && (typeof complete === 'function' ? complete(answers) : complete)}
        <button type="reset" className="mk-button mk-button--tonal">
          {labels.restart ?? 'Empezar de nuevo'}
        </button>
      </div>
    </form>
  );
}

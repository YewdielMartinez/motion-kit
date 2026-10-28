import { MkElement, defineElement, type OptionType } from '../../elements/base';
import type { Instance } from '../../core/types';
import { createQuestionnaire, type QuestionnaireInstance } from './engine';

interface QuestionData {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'single' | 'multiple';
  options?: Array<string | { value: string; label: string }>;
  required?: boolean;
  description?: string;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string) => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  if (text !== undefined) element.textContent = text;
  return element;
};

/** The same form the React <Questionnaire> renders, built with DOM APIs (all text as text). */
function buildForm(questions: QuestionData[]) {
  const form = el('form', { class: 'mk-questionnaire', novalidate: '' });
  const progress = el('div', { 'data-mk-question-progress': '', 'aria-hidden': 'true' });
  progress.append(el('span', { 'data-mk-question-bar': '' }));
  form.append(progress);
  questions.forEach((question, i) => {
    const titleId = `${question.id}-title`;
    const section = el('section', { 'data-mk-question': '', 'aria-labelledby': titleId });
    if (i) section.hidden = true;
    section.append(el('p', { 'data-mk-question-step': '' }, `Pregunta ${i + 1} de ${questions.length}`));
    const title = el('h3', { id: titleId, 'data-mk-step-title': '', 'data-mk-flow-item': '' }, question.label);
    if (question.required) title.append(el('span', { 'data-mk-question-required': '', 'aria-hidden': 'true' }, ' *'));
    section.append(title);
    if (question.description) section.append(el('p', { 'data-mk-question-description': '', 'data-mk-flow-item': '' }, question.description));
    const field = el('div', { 'data-mk-question-field': '', 'data-mk-flow-item': '' });
    if (question.type === 'text' || question.type === 'textarea') {
      const input = question.type === 'text' ? el('input', { type: 'text' }) : el('textarea', { rows: '4' });
      input.name = question.id;
      input.required = Boolean(question.required);
      input.setAttribute('aria-labelledby', titleId);
      field.append(input);
    } else {
      const group = el('div', { role: question.type === 'single' ? 'radiogroup' : 'group', 'aria-labelledby': titleId, 'data-mk-question-options': '' });
      for (const raw of question.options ?? []) {
        const option = typeof raw === 'string' ? { value: raw, label: raw } : raw;
        const label = el('label', { 'data-mk-question-option': '' });
        const input = el('input', { type: question.type === 'single' ? 'radio' : 'checkbox' });
        input.name = question.id;
        input.value = option.value;
        input.required = Boolean(question.required);
        label.append(input, el('span', {}, option.label));
        group.append(label);
      }
      field.append(group);
    }
    section.append(field);
    const actions = el('div', { 'data-mk-question-actions': '', 'data-mk-flow-item': '' });
    if (i) actions.append(el('button', { type: 'button', class: 'mk-button mk-button--text', 'data-mk-question-prev': '' }, 'Anterior'));
    actions.append(
      i < questions.length - 1
        ? el('button', { type: 'button', class: 'mk-button', 'data-mk-question-next': '' }, 'Siguiente')
        : el('button', { type: 'submit', class: 'mk-button' }, 'Finalizar'),
    );
    section.append(actions);
    form.append(section);
  });
  form.append(el('p', { 'data-mk-question-error': '', role: 'alert' }));
  const done = el('div', { 'data-mk-question-complete': '' });
  done.hidden = true;
  done.append(el('p', {}, '¡Gracias! Respuestas enviadas.'), el('button', { type: 'reset', class: 'mk-button mk-button--tonal' }, 'Empezar de nuevo'));
  form.append(done);
  return form;
}

/**
 * <mk-questionnaire><form>…<section data-mk-question>…</section>…</form></mk-questionnaire>
 * or, empty, <mk-questionnaire questions='[{"id":"name","label":"Nombre","type":"text","required":true}]'>.
 * Emits mk:question ({index, previous, answers}), mk:invalid and mk:complete ({answers}).
 */
export class MkQuestionnaireElement extends MkElement<Instance> {
  static options: Record<string, OptionType> = { questions: 'json', index: 'number' };

  questionnaire: QuestionnaireInstance | null = null;

  protected create(options: Record<string, unknown>): Instance {
    const questions = Array.isArray(options.questions) ? (options.questions as QuestionData[]) : null;
    const built = questions && !this.querySelector('[data-mk-question]') ? buildForm(questions) : null;
    if (built) this.append(built);
    const engine = createQuestionnaire(this, { index: options.index as number | undefined });
    this.questionnaire = engine;
    return {
      destroy: () => {
        engine.destroy();
        built?.remove();
        this.questionnaire = null;
      },
    };
  }

  next() {
    return this.questionnaire?.next() ?? Promise.resolve(false);
  }

  prev() {
    return this.questionnaire?.prev() ?? Promise.resolve();
  }

  reset() {
    this.questionnaire?.reset();
  }

  get answers() {
    return this.questionnaire?.answers ?? {};
  }
}

export const defineQuestionnaire = () => defineElement('mk-questionnaire', MkQuestionnaireElement);

import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { createSteps } from '../steps/engine';
import { shake } from '../../motion/micro';

/*
 * Questionnaire: a native form split into [data-mk-question] steps, moved by
 * the steps engine (flow out/in, counter, focus on the title). Next validates
 * the current step first — required text, choices and checkbox groups (one
 * checked is enough) — marks invalid fields, writes the message and focuses
 * the first one. Submitting on the last step completes once; native reset
 * clears errors and completion and returns to the first step.
 * Parts: [data-mk-question], [data-mk-question-next|prev], [data-mk-question-error],
 * [data-mk-question-complete], [data-mk-counter] (step number).
 */

export type QuestionnaireAnswers = Record<string, string | string[]>;

export interface QuestionnaireLabels {
  required?: string;
  choice?: string;
}

export interface QuestionnaireOptions {
  index?: number;
  labels?: QuestionnaireLabels;
  onChange?: (index: number, answers: QuestionnaireAnswers) => void;
  onComplete?: (answers: QuestionnaireAnswers) => void;
}

export interface QuestionnaireInstance extends Instance {
  /** Validate the current step and go on (or complete on the last one). */
  next(): Promise<boolean>;
  prev(): Promise<void>;
  /** Native form reset: clears answers, errors and completion. */
  reset(): void;
  readonly answers: QuestionnaireAnswers;
  readonly index: number;
  readonly count: number;
  readonly complete: boolean;
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const FIELDS = 'input[name], select[name], textarea[name]';
const SKIP = new Set(['button', 'submit', 'reset', 'image', 'file']);
let sequence = 0;

/** Answers of a form keyed by field name: checkboxes and multi-selects give arrays. */
export function readAnswers(form: HTMLElement): QuestionnaireAnswers {
  const answers: QuestionnaireAnswers = {};
  for (const field of form.querySelectorAll<Field>(FIELDS)) {
    if (field.disabled || SKIP.has(field.type)) continue;
    const { name } = field;
    if (field instanceof HTMLInputElement && field.type === 'checkbox') {
      const list = (answers[name] as string[] | undefined) ?? [];
      if (field.checked) list.push(field.value);
      answers[name] = list;
    } else if (field instanceof HTMLInputElement && field.type === 'radio') {
      if (field.checked) answers[name] = field.value;
      else answers[name] ??= '';
    } else if (field instanceof HTMLSelectElement && field.multiple) {
      answers[name] = [...field.selectedOptions].map((option) => option.value);
    } else answers[name] = field.value;
  }
  return answers;
}

export function createQuestionnaire(root: HTMLElement | null, options: QuestionnaireOptions = {}): QuestionnaireInstance {
  const form = root instanceof HTMLFormElement ? root : root?.querySelector('form') ?? null;
  const sections = form ? [...form.querySelectorAll<HTMLElement>('[data-mk-question]')] : [];
  if (!root || !form || !sections.length) {
    return inert({ next: async () => false, prev: async () => {}, reset() {}, answers: {}, index: -1, count: 0, complete: false });
  }
  const scope = createScope();
  const labels = { required: 'Completa este campo.', choice: 'Elige al menos una opción.', ...options.labels };
  for (const section of sections) if (!section.hasAttribute('data-mk-step')) scope.attr(section, 'data-mk-step', '');
  const start = Math.min(sections.length - 1, Math.max(0, Math.round(options.index ?? 0)));
  let index = start;
  let complete = false;
  // Our own navigation buttons only (not [data-mk-step-*]): steps never skips validation.
  const steps = createSteps(form, { index: start, animateFirst: false });
  scope.add(() => steps.destroy());
  scope.attr(form, 'novalidate', '');
  scope.attr(form, 'data-mk-questionnaire', '');

  const fieldsOf = (section: HTMLElement) => [...section.querySelectorAll<Field>(FIELDS)].filter((field) => !field.disabled && !SKIP.has(field.type));
  const errorOf = (section: HTMLElement) => section.querySelector<HTMLElement>('[data-mk-question-error]') ?? form.querySelector<HTMLElement>('[data-mk-question-error]');
  const errorTexts = new Map<HTMLElement, string | null>();
  const writeError = (element: HTMLElement | null, text: string) => {
    if (!element) return;
    if (!errorTexts.has(element)) errorTexts.set(element, element.textContent);
    element.textContent = text;
  };
  scope.add(() => errorTexts.forEach((text, element) => (element.textContent = text)));
  for (const element of form.querySelectorAll<HTMLElement>('[data-mk-question-error]')) {
    if (!element.id) scope.attr(element, 'id', `mk-question-error-${++sequence}`);
    if (!element.matches('output') && !element.hasAttribute('role')) scope.attr(element, 'role', 'alert');
  }

  const markValid = (field: Field) => {
    scope.attr(field, 'aria-invalid', null);
    scope.attr(field, 'aria-errormessage', null);
  };
  const clearErrors = () => {
    for (const field of form.querySelectorAll<Field>(FIELDS)) markValid(field);
    for (const element of form.querySelectorAll<HTMLElement>('[data-mk-question-error]')) writeError(element, '');
  };

  /** Invalid fields of a step and the first message. */
  const check = (section: HTMLElement) => {
    const invalid: Field[] = [];
    let message = '';
    const groups = new Map<string, HTMLInputElement[]>();
    for (const field of fieldsOf(section)) {
      if (field instanceof HTMLInputElement && (field.type === 'checkbox' || field.type === 'radio')) {
        const group = groups.get(field.name) ?? [];
        group.push(field);
        groups.set(field.name, group);
        continue;
      }
      const empty = field.required && !field.value.trim();
      if (empty || !field.checkValidity()) {
        invalid.push(field);
        message ||= empty ? labels.required : field.validationMessage || labels.required;
      }
    }
    for (const group of groups.values()) {
      const required = group.some((field) => field.required) || Boolean(group[0]!.closest('[data-mk-required]'));
      if (required && !group.some((field) => field.checked)) {
        invalid.push(...group);
        message ||= labels.choice;
      }
    }
    return { invalid, message };
  };

  const validate = (section: HTMLElement) => {
    clearErrors();
    const { invalid, message } = check(section);
    if (!invalid.length) return true;
    const error = errorOf(section);
    writeError(error, message);
    for (const field of invalid) {
      scope.attr(field, 'aria-invalid', 'true');
      if (error?.id) scope.attr(field, 'aria-errormessage', error.id);
    }
    invalid[0]!.focus();
    shake(invalid[0]!.closest('[data-mk-question-options], [data-mk-question-field]') ?? invalid[0]!);
    root.dispatchEvent(new CustomEvent('mk:invalid', { bubbles: true, detail: { index, fields: invalid } }));
    return false;
  };

  const render = () => {
    scope.attr(form, 'data-mk-complete', complete ? '' : null);
    form.style.setProperty('--mk-question-progress', String(complete ? 1 : (index + 1) / sections.length));
    for (const panel of form.querySelectorAll<HTMLElement>('[data-mk-question-complete]')) scope.attr(panel, 'hidden', complete ? null : '');
  };
  scope.attr(form, 'style', form.getAttribute('style'));

  const finish = () => {
    if (complete) return;
    complete = true;
    render();
    const answers = readAnswers(form);
    const panel = form.querySelector<HTMLElement>('[data-mk-question-complete]');
    if (panel) {
      if (!panel.hasAttribute('tabindex')) scope.attr(panel, 'tabindex', '-1');
      panel.focus({ preventScroll: true });
    }
    options.onComplete?.(answers);
    root.dispatchEvent(new CustomEvent('mk:complete', { bubbles: true, detail: { answers } }));
  };

  const go = async (to: number) => {
    const previous = index;
    index = to;
    render();
    await steps.goTo(to);
    if (scope.disposed) return;
    const answers = readAnswers(form);
    options.onChange?.(index, answers);
    root.dispatchEvent(new CustomEvent('mk:question', { bubbles: true, detail: { index, previous, answers } }));
  };

  // Everything before the first await runs at once: a submit completes synchronously.
  const next = async () => {
    if (scope.disposed) return false;
    if (complete) return true;
    if (!validate(sections[index]!)) return false;
    if (index === sections.length - 1) {
      finish();
      return true;
    }
    await go(index + 1);
    return !scope.disposed;
  };
  const prev = async () => {
    if (scope.disposed || complete || index === 0) return;
    clearErrors();
    await go(index - 1);
  };

  scope.on(form, 'click', (event) => {
    const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-question-next], [data-mk-question-prev]');
    if (!trigger || !form.contains(trigger)) return;
    event.preventDefault();
    if (trigger.hasAttribute('data-mk-question-next')) void next();
    else void prev();
  });
  scope.on(form, 'submit', (event) => {
    event.preventDefault();
    void next();
  });
  // A corrected field stops being invalid as soon as it is.
  const recheck = (event: Event) => {
    const field = (event.target as Element | null)?.closest<Field>(FIELDS);
    if (!field || field.getAttribute('aria-invalid') !== 'true') return;
    const section = field.closest<HTMLElement>('[data-mk-question]');
    if (!section) return;
    const { invalid } = check(section);
    for (const candidate of fieldsOf(section)) if (!invalid.includes(candidate)) markValid(candidate);
    if (!invalid.length) writeError(errorOf(section), '');
  };
  scope.on(form, 'input', recheck);
  scope.on(form, 'change', recheck);
  scope.on(form, 'reset', (event) => {
    if (event.defaultPrevented) return;
    clearErrors();
    complete = false;
    if (index !== 0) void go(0);
    else render();
  });
  render();

  return {
    next,
    prev,
    reset() {
      if (!scope.disposed) form.reset();
    },
    get answers() {
      return readAnswers(form);
    },
    get index() {
      return index;
    },
    get count() {
      return sections.length;
    },
    get complete() {
      return complete;
    },
    destroy: () => scope.dispose(),
  };
}

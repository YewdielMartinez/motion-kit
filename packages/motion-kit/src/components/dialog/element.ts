import { MkElement, defineElement, type OptionType } from '../../elements/base';
import type { Instance } from '../../core/types';
import { iconSvg } from '../icons';
import type { SharedSplit } from '../../motion/morph';
import { createDialog, fillDialogLabels, type DialogInstance, type DialogLabels, type DialogOptions, type DialogPlacement, type DialogVariant } from './engine';

/** Labels from the `labels` JSON attribute, with `close-label` as the close text when the JSON has none. */
function labelsOf(options: Record<string, unknown>): Required<DialogLabels> {
  const given = (options.labels && typeof options.labels === 'object' ? options.labels : {}) as DialogLabels;
  return fillDialogLabels({ ...given, close: given.close || (options.closeLabel as string | undefined) });
}

/**
 * <mk-dialog id="crear" heading="Crear proyecto" [description] [shared="id"] [variant="liquid"]
 *   [placement="anchor|side"] [size="sm|lg|xl"] [float="key"] [no-backdrop] [persistent] [no-drag]
 *   [labels='{"close":"Close","float":"Float","dock":"Dock"}'] [close-label] [dividers]
 *   [shared-split="words|chars|auto|fade"] [shared-stagger="0.02"] [shared-fade]>…</mk-dialog>
 * `shared-split` / `shared-stagger` are the defaults for every data-mk-shared piece; `shared-fade` makes the heading's piece cross-fade.
 * `size`, `dividers`, `labels` and `close-label` change in place (an open dialog stays open); the other attributes rebuild it.
 * Any [data-mk-open="crear"] opens it from that button. On connect its children
 * move into a <dialog class="mk-dialog"> (with `heading`, a header with title and
 * close button and a body are made for them); on disconnect they move back.
 */
export class MkDialogElement extends MkElement<Instance> {
  static options: Record<string, OptionType> = {
    variant: 'string',
    placement: 'string',
    size: 'string',
    heading: 'string',
    description: 'string',
    float: 'string',
    noBackdrop: 'boolean',
    persistent: 'boolean',
    noDrag: 'boolean',
    closeLabel: 'string',
    labels: 'json',
    dividers: 'boolean',
    shared: 'string',
    sharedFade: 'boolean',
    sharedSplit: 'string',
    sharedStagger: 'number',
  };

  dialog: DialogInstance | null = null;
  private surface: HTMLDialogElement | null = null;
  private sizeClasses: string[] = [];
  /** The close button this element built from `heading` (it carries its own aria-label). */
  private builtClose: HTMLElement | null = null;

  /** Classes that carry the size on the built <dialog> (Drawer uses its own). */
  protected classesFor(size: string | null | undefined): string[] {
    return size && size !== 'md' ? [`mk-dialog--${size}`] : [];
  }

  private applySize(size: string | null | undefined) {
    if (!this.surface) return;
    this.surface.classList.remove(...this.sizeClasses);
    this.sizeClasses = this.classesFor(size);
    this.surface.classList.add(...this.sizeClasses);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance || !this.surface) return;
    if (name === 'size') this.applySize(next);
    else if (name === 'dividers') this.surface.toggleAttribute('data-mk-dividers', next !== null && next !== 'false');
    else if (name === 'labels' || name === 'close-label') {
      const labels = labelsOf(this.options);
      this.dialog?.setLabels?.(labels);
      this.builtClose?.setAttribute('aria-label', labels.close);
    }
    else super.attributeChangedCallback(name, previous, next);
  }

  protected create(options: Record<string, unknown>): Instance {
    const original = [...this.childNodes];
    const dialog = document.createElement('dialog');
    dialog.className = 'mk-dialog';
    this.surface = dialog;
    this.applySize(options.size as string | undefined);
    if (options.dividers) dialog.setAttribute('data-mk-dividers', '');
    const hasParts = original.some((node) => node instanceof Element && node.matches('[data-mk-part]'));
    const labels = labelsOf(options);
    const closeLabel = labels.close;
    if (options.heading) {
      const header = document.createElement('header');
      header.dataset.mkPart = 'header';
      const text = document.createElement('div');
      const title = document.createElement('h2');
      title.dataset.mkPart = 'title';
      title.textContent = options.heading as string;
      if (options.shared) {
        title.dataset.mkShared = options.shared as string;
        if (options.sharedFade) title.dataset.mkSharedFade = '';
      }
      text.append(title);
      if (options.description) {
        const description = document.createElement('p');
        description.dataset.mkPart = 'description';
        description.textContent = options.description as string;
        text.append(description);
      }
      const actions = document.createElement('div');
      actions.dataset.mkPart = 'actions';
      if (options.float) {
        const handle = document.createElement('button');
        handle.type = 'button';
        handle.dataset.mkPart = 'handle';
        handle.innerHTML = iconSvg('expand', 18);
        actions.append(handle);
      }
      const close = document.createElement('button');
      close.type = 'button';
      close.dataset.mkPart = 'close';
      close.setAttribute('aria-label', closeLabel);
      this.builtClose = close;
      close.innerHTML = iconSvg('close');
      actions.append(close);
      header.append(text, actions);
      const body = document.createElement('div');
      body.dataset.mkPart = 'body';
      // A footer stays out of the scrolling body.
      const isFooter = (node: Node) => node instanceof Element && node.matches('[data-mk-part="footer"]');
      body.append(...original.filter((node) => !isFooter(node)));
      dialog.append(header, body, ...original.filter(isFooter));
    } else if (hasParts) {
      dialog.append(...original);
    } else {
      const body = document.createElement('div');
      body.dataset.mkPart = 'body';
      body.append(...original);
      dialog.append(body);
    }
    this.append(dialog);

    const engine = this.createEngine(dialog, {
      variant: (options.variant as DialogVariant) ?? 'morph',
      placement: (options.placement as DialogPlacement) ?? 'center',
      backdrop: !options.noBackdrop,
      closeOnBackdrop: !options.persistent,
      drag: !options.noDrag,
      float: (options.float as string) || false,
      triggers: this.id || false,
      labels,
      sharedSplit: (options.sharedSplit as SharedSplit | undefined) || undefined,
      sharedStagger: typeof options.sharedStagger === 'number' ? options.sharedStagger : undefined,
    }, options);
    this.dialog = engine;
    return {
      destroy: () => {
        engine.destroy();
        this.append(...original);
        dialog.remove();
        this.dialog = null;
        this.surface = null;
        this.builtClose = null;
        this.sizeClasses = [];
      },
    };
  }

  /** The engine on the built <dialog> (Drawer swaps it). */
  protected createEngine(dialog: HTMLDialogElement, options: DialogOptions, _attributes: Record<string, unknown>): DialogInstance {
    return createDialog(dialog, options);
  }

  open(origin?: HTMLElement | null) {
    this.dialog?.open(origin);
  }

  close() {
    this.dialog?.close();
  }

  get isOpen() {
    return this.dialog?.isOpen ?? false;
  }
}

export const defineDialog = () => defineElement('mk-dialog', MkDialogElement);

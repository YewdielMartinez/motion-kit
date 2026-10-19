import { defineElement } from './base';
import { MkThemePickerElement } from '../components/theme-picker/element';
import { MkDialogElement } from '../components/dialog/element';
import { MkMenuElement } from '../components/menu/element';
import { MkToasterElement } from '../components/toast/element';
import { MkChatBackgroundElement } from '../components/chat-background/element';
import { MkChatElement } from '../components/chat/element';
import { MkNavElement } from '../components/nav/element';
import { MkStepsElement } from '../components/steps/element';
import { MkCursorElement } from '../components/cursor/element';
import { MkIslandElement } from '../components/island/element';
// new-component:imports (scripts/new-component.mjs inserts above this line)

export { MkElement, SafeHTMLElement, defineElement, type OptionType } from './base';
export { MkThemePickerElement } from '../components/theme-picker/element';
export { MkDialogElement } from '../components/dialog/element';
export { MkMenuElement } from '../components/menu/element';
export { MkToasterElement } from '../components/toast/element';
export { MkChatBackgroundElement } from '../components/chat-background/element';
export { MkChatElement } from '../components/chat/element';
export { MkNavElement } from '../components/nav/element';
export { MkStepsElement } from '../components/steps/element';
export { MkCursorElement } from '../components/cursor/element';
export { toast } from '../components/toast/store';
export { MkIslandElement } from '../components/island/element';
// new-component:exports

/** Tag name → element class, for every component. */
export const ELEMENTS = {
  'mk-theme-picker': MkThemePickerElement,
  'mk-dialog': MkDialogElement,
  'mk-menu': MkMenuElement,
  'mk-toaster': MkToasterElement,
  'mk-chat-background': MkChatBackgroundElement,
  'mk-chat': MkChatElement,
  'mk-nav': MkNavElement,
  'mk-steps': MkStepsElement,
  'mk-cursor': MkCursorElement,
  'mk-island': MkIslandElement,
  // new-component:entries
} as const;

export type ElementName = keyof typeof ELEMENTS;

/** Register every motion-kit element (or the ones named). Safe to call more than once. */
export function defineElements(names: ElementName[] = Object.keys(ELEMENTS) as ElementName[]) {
  for (const name of names) defineElement(name, ELEMENTS[name]);
}

import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createStudioDock, type StudioDockInstance, type StudioDockView } from './engine';
export class MkStudioDockElement extends MkElement<StudioDockInstance> {
  static options: Record<string, OptionType> = { duration: 'number', ease: 'string', focusOnOpen: 'boolean', trapFocus: 'boolean' };
  protected create(options: Record<string, unknown>) { return createStudioDock(this, options); }
  open(view?: StudioDockView) { this.instance?.open(view); }
  close() { this.instance?.close(); }
  toggle() { this.instance?.toggle(); }
  selectPage(index: number) { this.instance?.selectPage(index); }
}
export const defineStudioDock = () => defineElement('mk-studio-dock', MkStudioDockElement);

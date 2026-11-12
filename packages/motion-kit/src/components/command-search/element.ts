import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createCommandSearch, type CommandItem, type CommandSearchInstance } from './engine';

/**
 * <mk-command-search class="mk-command-search" items='[{"id":"charts","label":"Charts","group":"Páginas","href":"/chart"}]'>
 *   <button data-mk-command-open>Buscar <kbd>⌘K</kbd></button>
 * </mk-command-search>
 * ⌘K / Ctrl+K or the button opens it. Emits mk:select ({item}, cancelable), mk:query ({query}), mk:open and mk:close.
 * Server results: filter="false" debounce="200", listen to mk:query, toggle the `loading` attribute and set `items`
 * (both update in place: the query and the focus stay).
 * Other languages: labels='{"results":"Results","count":"{count} results","loading":"Searching…","navigate":"Navigate","select":"Select"}'.
 */
export class MkCommandSearchElement extends MkElement<CommandSearchInstance> {
  static options: Record<string, OptionType> = {
    items: 'json',
    placeholder: 'string',
    emptyLabel: 'string',
    label: 'string',
    shortcut: 'boolean',
    limit: 'number',
    filter: 'boolean',
    highlight: 'boolean',
    loading: 'boolean',
    debounce: 'number',
    labels: 'json',
  };

  protected create(options: Record<string, unknown>) {
    return createCommandSearch(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'items') this.instance.setItems((this.options.items as CommandItem[] | undefined) ?? []);
    else if (name === 'loading') this.instance.setLoading(next !== null && next !== 'false');
    else super.attributeChangedCallback(name, previous, next);
  }

  open() {
    this.instance?.open();
  }

  close() {
    this.instance?.close();
  }

  setItems(items: CommandItem[]) {
    this.instance?.setItems(items);
  }

  setLoading(loading: boolean) {
    this.instance?.setLoading(loading);
  }
}

export const defineCommandSearch = () => defineElement('mk-command-search', MkCommandSearchElement);

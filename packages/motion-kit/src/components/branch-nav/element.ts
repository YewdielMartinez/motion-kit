import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { BRANCH_NAV_LIVE, createBranchNav, type BranchNavInstance } from './engine';

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
/** Attributes that update the live engine instead of recreating it. */
const LIVE = new Set(BRANCH_NAV_LIVE.map(kebab));

/**
 * <mk-branch-nav class="mk-branch-nav" items='[…]' default-active="install"></mk-branch-nav>,
 * or a nested <ul> inside it (see README). Emits mk:select ({value, item}) and mk:toggle ({index, open}).
 */
export class MkBranchNavElement extends MkElement<BranchNavInstance> {
  static options: Record<string, OptionType> = {
    items: 'json',
    defaultOpen: 'list',
    defaultActive: 'string',
    color: 'string',
    accentColor: 'string',
    lineColor: 'string',
    // Lengths: a bare number is px; '100%', 'auto', '18rem'… go through as CSS.
    width: 'string',
    minWidth: 'string',
    maxWidth: 'string',
    rowHeight: 'number',
    indent: 'number',
    trunk: 'number',
    radius: 'number',
    lineWidth: 'number',
    fontSize: 'number',
    drawDuration: 'number',
    foldDuration: 'number',
    label: 'string',
    emptyText: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createBranchNav(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const options = this.options;
    if (LIVE.has(name)) {
      const live: Record<string, unknown> = {};
      for (const key of BRANCH_NAV_LIVE) live[key] = options[key];
      this.instance.update(live);
      return;
    }
    // New items or labels keep what is open and active; new defaults start over.
    const kept = name.startsWith('default-') ? {} : { defaultActive: this.instance.active, defaultOpen: this.instance.open.length ? this.instance.open : [-1] };
    this.instance.destroy();
    this.instance = this.create({ ...options, ...kept });
  }

  get active() {
    return this.instance?.active ?? '';
  }

  select(value: string, notify = false) {
    this.instance?.select(value, notify);
  }

  toggle(index: number, open?: boolean) {
    this.instance?.toggle(index, open);
  }
}

export const defineBranchNav = () => defineElement('mk-branch-nav', MkBranchNavElement);

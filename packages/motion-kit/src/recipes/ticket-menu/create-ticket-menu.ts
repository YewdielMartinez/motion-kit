import { createMenu, type MenuInstance, type MenuOptions } from '../../components/menu/engine';

export type TicketMenuOptions = Omit<MenuOptions, 'ticket'>;
export type TicketMenuInstance = MenuInstance;
export const createTicketMenu = (root: HTMLElement | null, options: TicketMenuOptions = {}): TicketMenuInstance =>
  createMenu(root, { ...options, ticket: true });

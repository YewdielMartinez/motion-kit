/*
 * Trees (tree-view, file-explorer, json-viewer), the pure part: finding a node
 * and its path, three-state checks (a branch is checked when every child is,
 * mixed when some are; checking a branch checks everything under it, except
 * disabled nodes, which keep their state and do not count for their branch)
 * and searching (the matches, the ancestors that keep them visible and open;
 * accents and case ignored).
 */

export interface TreeNode {
  id: string;
  label: string;
  children?: TreeNode[];
  /** A short glyph before the label. */
  icon?: string;
  disabled?: boolean;
  /** Has children that loadChildren() will bring. */
  hasChildren?: boolean;
  /** Anything the app wants to keep with the node. */
  data?: unknown;
}

export type CheckState = 'true' | 'false' | 'mixed';

export const isBranch = (node: TreeNode) => Boolean(node.children?.length || node.hasChildren);

/** Every node, depth first, with its depth and parent. */
export function walk(nodes: TreeNode[], visit: (node: TreeNode, depth: number, parent: TreeNode | null) => void, depth = 0, parent: TreeNode | null = null) {
  for (const node of nodes) {
    visit(node, depth, parent);
    if (node.children) walk(node.children, visit, depth + 1, node);
  }
}

/** The node with `id` and the path from the top to it (it included). */
export function findNode(nodes: TreeNode[], id: string): { node: TreeNode; path: TreeNode[] } | null {
  for (const node of nodes) {
    if (node.id === id) return { node, path: [node] };
    if (node.children) {
      const found = findNode(node.children, id);
      if (found) return { node: found.node, path: [node, ...found.path] };
    }
  }
  return null;
}

/** Each node's state: leaves from `checked`, branches from their children (the enabled ones, when there are). */
export function checkStates(nodes: TreeNode[], checked: Set<string>): Map<string, CheckState> {
  const states = new Map<string, CheckState>();
  const visit = (node: TreeNode): CheckState => {
    let state: CheckState;
    if (!node.children?.length) state = checked.has(node.id) ? 'true' : 'false';
    else {
      const all = node.children.map(visit);
      const enabled = all.filter((_, i) => !node.children![i]!.disabled);
      const children = enabled.length ? enabled : all;
      state = children.every((child) => child === 'true') ? 'true' : children.every((child) => child === 'false') ? 'false' : 'mixed';
    }
    states.set(node.id, state);
    return state;
  };
  nodes.forEach(visit);
  return states;
}

/** Check or uncheck `id` and everything under it but disabled nodes; returns the new set (branches follow their children). */
export function toggleCheck(nodes: TreeNode[], checked: Set<string>, id: string, value?: boolean): Set<string> {
  const found = findNode(nodes, id);
  if (!found) return new Set(checked);
  const states = checkStates(nodes, checked);
  const on = value ?? states.get(id) !== 'true';
  const next = new Set(checked);
  const set = (node: TreeNode) => {
    if (on) next.add(node.id);
    else next.delete(node.id);
    for (const child of node.children ?? []) if (!child.disabled) set(child);
  };
  set(found.node);
  // Branches mirror their children.
  const after = checkStates(nodes, next);
  walk(nodes, (node) => {
    if (!node.children?.length) return;
    if (after.get(node.id) === 'true') next.add(node.id);
    else next.delete(node.id);
  });
  return next;
}

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * The nodes whose text has `query` (accents and case ignored), the ancestors
 * that keep them visible, and the branches to open to show them.
 */
export function searchTree(nodes: TreeNode[], query: string, text: (node: TreeNode) => string = (node) => node.label) {
  const needle = fold(query.trim());
  const matches = new Set<string>();
  const visible = new Set<string>();
  const open = new Set<string>();
  if (!needle) return { matches, visible, open, active: false };
  const visit = (node: TreeNode, ancestors: TreeNode[]) => {
    if (fold(text(node)).includes(needle)) {
      matches.add(node.id);
      visible.add(node.id);
      for (const ancestor of ancestors) {
        visible.add(ancestor.id);
        open.add(ancestor.id);
      }
    }
    for (const child of node.children ?? []) visit(child, [...ancestors, node]);
  };
  for (const node of nodes) visit(node, []);
  return { matches, visible, open, active: true };
}

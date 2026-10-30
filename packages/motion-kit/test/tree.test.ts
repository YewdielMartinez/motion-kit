import { describe, expect, test } from 'vitest';
import { checkStates, findNode, searchTree, toggleCheck, type TreeNode } from '../src/core/tree';
import { dayLabel, relativeTime } from '../src/core/relative-time';

const TREE: TreeNode[] = [
  { id: 'docs', label: 'Documentos', children: [
    { id: 'cv', label: 'Currículum.pdf' },
    { id: 'facturas', label: 'Facturas', children: [{ id: 'f1', label: 'Enero' }, { id: 'f2', label: 'Febrero' }] },
  ] },
  { id: 'fotos', label: 'Fotos', children: [{ id: 'playa', label: 'Playa' }] },
];

describe('trees', () => {
  test('find a node and its path', () => {
    expect(findNode(TREE, 'f2')!.path.map((node) => node.id)).toEqual(['docs', 'facturas', 'f2']);
    expect(findNode(TREE, 'nada')).toBeNull();
  });

  test('three-state checks: a branch follows its children; checking a branch checks under it', () => {
    let checked = toggleCheck(TREE, new Set(), 'f1');
    let states = checkStates(TREE, checked);
    expect([states.get('f1'), states.get('facturas'), states.get('docs')]).toEqual(['true', 'mixed', 'mixed']);
    checked = toggleCheck(TREE, checked, 'f2');
    states = checkStates(TREE, checked);
    expect([states.get('facturas'), states.get('docs')]).toEqual(['true', 'mixed']);
    expect(checked.has('facturas')).toBe(true);
    checked = toggleCheck(TREE, checked, 'docs');
    expect([...checked].sort()).toEqual(['cv', 'docs', 'f1', 'f2', 'facturas']);
    checked = toggleCheck(TREE, checked, 'docs');
    expect(checked.size).toBe(0);
  });

  test('disabled nodes keep their state and do not count for their branch', () => {
    const nodes: TreeNode[] = [{ id: 'team', label: 'Equipo', children: [{ id: 'invite', label: 'Invitar' }, { id: 'remove', label: 'Quitar', disabled: true }] }];
    let checked = toggleCheck(nodes, new Set(), 'team');
    expect([...checked].sort()).toEqual(['invite', 'team']);
    expect(checkStates(nodes, checked).get('team')).toBe('true');
    checked = toggleCheck(nodes, checked, 'team');
    expect(checked.size).toBe(0);
    checked = toggleCheck(nodes, new Set(['remove']), 'team');
    expect([...checked].sort()).toEqual(['invite', 'remove', 'team']);
    expect([...toggleCheck(nodes, checked, 'team')]).toEqual(['remove']);
  });

  test('search: matches without accents or case, their ancestors visible and open', () => {
    const result = searchTree(TREE, 'curriculum');
    expect([...result.matches]).toEqual(['cv']);
    expect([...result.visible].sort()).toEqual(['cv', 'docs']);
    expect([...result.open]).toEqual(['docs']);
    expect(searchTree(TREE, '  ').active).toBe(false);
  });

  test('relative times and day headings', () => {
    const now = new Date(2026, 10, 23, 12, 0);
    expect(relativeTime(new Date(2026, 10, 23, 11, 59, 40), now)).toBe('ahora');
    expect(relativeTime(new Date(2026, 10, 23, 11, 55), now)).toBe('hace 5 min');
    expect(relativeTime(new Date(2026, 10, 23, 9, 0), now)).toBe('hace 3 h');
    expect(relativeTime(new Date(2026, 10, 22, 18, 0), now)).toBe('ayer');
    expect(relativeTime(new Date(2026, 10, 20, 9, 0), now)).toBe('hace 3 días');
    expect(relativeTime(new Date(2026, 9, 2, 9, 0), now)).toBe('2 oct');
    expect(relativeTime(new Date(2025, 9, 2, 9, 0), now)).toBe('2 oct 2025');
    expect(dayLabel(new Date(2026, 10, 23, 8), now)).toBe('Hoy');
    expect(dayLabel(new Date(2026, 10, 22, 8), now)).toBe('Ayer');
    expect(dayLabel(new Date(2026, 10, 16, 8), now)).toBe('Lunes, 16 de noviembre');
  });
});

import { describe, expect, test } from 'vitest';
import { describeFilter, emptyFilter, hasConditions, isComplete, matchesFilter, newRule, operatorsFor, type FilterField, type FilterGroup } from '../src/core/filter';
import { segmentLayout } from '../src/core/segments';

const FIELDS: FilterField[] = [
  { key: 'nombre', label: 'Nombre' },
  { key: 'monto', label: 'Monto', type: 'number' },
  { key: 'fecha', label: 'Fecha', type: 'date' },
  { key: 'estado', label: 'Estado', type: 'select', options: [{ value: 'activo', label: 'Activo' }, { value: 'pausado', label: 'Pausado' }] },
  { key: 'vip', label: 'VIP', type: 'boolean' },
];
const ROWS = [
  { nombre: 'Árbol Café', monto: 120, fecha: '2026-11-03', estado: 'activo', vip: true },
  { nombre: 'Luna Ruiz', monto: 80, fecha: '2026-10-20', estado: 'pausado', vip: false },
  { nombre: 'Mar azul', monto: 300, fecha: '2026-11-15', estado: 'activo', vip: false },
];
const names = (filter: FilterGroup) => ROWS.filter((row) => matchesFilter(row, filter, FIELDS)).map((row) => row.nombre);

describe('filters', () => {
  test('operators per type; new rules start with the first; completeness', () => {
    expect(operatorsFor(FIELDS[1]).map((operator) => operator.id)).toContain('between');
    const rule = newRule(FIELDS[1]!);
    expect(rule).toMatchObject({ field: 'monto', operator: 'eq', value: null });
    expect(isComplete(rule, FIELDS)).toBe(false);
    expect(isComplete({ ...rule, value: 5 }, FIELDS)).toBe(true);
    expect(isComplete({ ...rule, operator: 'between', value: [1, null] }, FIELDS)).toBe(false);
    expect(isComplete({ ...rule, operator: 'empty' }, FIELDS)).toBe(true);
  });

  test('text ignores case and accents; numbers, dates and lists compare as such', () => {
    const one = (field: string, operator: string, value: unknown): FilterGroup => ({ id: 'g', combinator: 'and', rules: [{ id: 'r', field, operator, value: value as never }] });
    expect(names(one('nombre', 'contains', 'ARBOL'))).toEqual(['Árbol Café']);
    expect(names(one('nombre', 'starts', 'mar'))).toEqual(['Mar azul']);
    expect(names(one('monto', 'gte', 120))).toEqual(['Árbol Café', 'Mar azul']);
    expect(names(one('monto', 'between', [100, 200]))).toEqual(['Árbol Café']);
    expect(names(one('fecha', 'before', '2026-11-01'))).toEqual(['Luna Ruiz']);
    expect(names(one('fecha', 'between', ['2026-11-01', '2026-11-30']))).toEqual(['Árbol Café', 'Mar azul']);
    expect(names(one('estado', 'is_not', 'activo'))).toEqual(['Luna Ruiz']);
    expect(names(one('vip', 'true', null))).toEqual(['Árbol Café']);
  });

  test('AND / OR, nested groups, incomplete conditions do not filter; the sentence', () => {
    const filter: FilterGroup = {
      id: 'root',
      combinator: 'and',
      rules: [
        { id: 'a', field: 'estado', operator: 'is', value: 'activo' },
        { id: 'g', combinator: 'or', rules: [{ id: 'b', field: 'monto', operator: 'gt', value: 200 }, { id: 'c', field: 'vip', operator: 'true' }] },
        { id: 'd', field: 'nombre', operator: 'contains', value: '' },
      ],
    };
    expect(names(filter)).toEqual(['Árbol Café', 'Mar azul']);
    expect(describeFilter(filter, FIELDS)).toBe('Estado es Activo y (Monto mayor que 200 o VIP es sí)');
    expect(names(emptyFilter())).toHaveLength(3);
    expect(hasConditions(emptyFilter(), FIELDS)).toBe(false);
    expect(describeFilter(emptyFilter(), FIELDS)).toBe('');
  });

  test('a date and a time together follow the locale', () => {
    const order = (locale: string) => segmentLayout('datetime', locale).map((part) => ('literal' in part ? part.literal : part.type));
    expect(order('es')).toEqual(['day', '/', 'month', '/', 'year', ', ', 'hour', ':', 'minute']);
    expect(order('en-US')).toEqual(['month', '/', 'day', '/', 'year', ', ', 'hour', ':', 'minute', ' ', 'dayPeriod']);
  });
});

import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { safeFormat } from '../../src/core/dates';

test('probe', () => {
  const f = (locale: string) => safeFormat(locale, { month: 'long', year: 'numeric' });
  const out = [
    f('es').formatRange(new Date(2026, 10, 1), new Date(2026, 11, 31)),
    f('es').formatRange(new Date(2026, 11, 1), new Date(2027, 0, 31)),
    f('en-US').formatRange(new Date(2026, 10, 1), new Date(2026, 11, 31)),
    f('es').formatRange(new Date(2026, 10, 1), new Date(2026, 10, 30)),
  ];
  writeFileSync('test/.tmp-plan-check/probe.txt', out.map((s) => JSON.stringify(s)).join('\n'));
});

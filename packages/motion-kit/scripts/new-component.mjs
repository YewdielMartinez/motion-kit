#!/usr/bin/env node
// Scaffold a component with the motion-kit template:
//   pnpm new component <name>            (from the repo root)
//   node scripts/new-component.mjs component <name> [--pkg <dir>] [--playground <dir>]
// Writes engine/css/element/react/README, a test and the playground demos, adds
// the registry entry and the exports, then checks the registry.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkRegistry } from './registry-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = argv.indexOf(name);
  return at >= 0 ? resolve(argv[at + 1]) : fallback;
};
const PKG = flag('--pkg', join(here, '..'));
const PLAYGROUND = flag('--playground', join(PKG, '..', '..', 'apps', 'playground'));
const [kind, name] = argv.filter((arg, i) => !arg.startsWith('--') && !argv[i - 1]?.startsWith('--'));

const fail = (message) => {
  process.stderr.write(`new-component: ${message}\n`);
  process.exit(1);
};

if (kind !== 'component' || !name) fail('usage: pnpm new component <kebab-case-name>');
if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) fail(`"${name}" is not kebab-case (e.g. demo-card)`);
const registryPath = join(PKG, 'registry.json');
const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
if (registry.entries[name]) fail(`"${name}" already exists in registry.json`);
const folder = join(PKG, 'src', 'components', name);
if (existsSync(folder)) fail(`${folder} already exists`);

const pascal = name.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const version = JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8')).version;
const [major, minor] = version.split('.').map(Number);
const since = `${major}.${minor + 1}.0`;

const files = {
  [`src/components/${name}/engine.ts`]: `import { gsap, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * ${pascal}: what it does and where its parameters come from (kit file, timings).
 * Contract: works on existing markup, takes defaults from core/timing.ts,
 * respects reduced motion, and destroy() leaves the DOM as it found it.
 */

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ${pascal}Options {}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ${pascal}Instance extends Instance {}

export function create${pascal}(root: HTMLElement | null, options: ${pascal}Options = {}): ${pascal}Instance {
  if (!root) {
    warnOnce('${name}: missing root');
    return inert();
  }
  registerMotion();
  const scope = createScope();
  const ctx = gsap.context(() => {});
  void options;
  root.dataset.mkReady = '';

  return {
    destroy() {
      scope.dispose();
      ctx.revert();
      delete root.dataset.mkReady;
    },
  };
}
`,
  [`src/components/${name}/${name}.css`]: `/* ${name} — styles on the --mk-* tokens; parts are [data-mk-part="…"]. */
.mk-${name},
mk-${name} {
  --mk-${name}-radius: var(--mk-radius-lg);
  display: block;
  border-radius: var(--mk-${name}-radius);
}

@media (prefers-reduced-motion: reduce) {
  .mk-${name},
  mk-${name} {
    transition: none;
  }
}
`,
  [`src/components/${name}/element.ts`]: `import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { create${pascal}, type ${pascal}Instance } from './engine';

/** <mk-${name}></mk-${name}> */
export class Mk${pascal}Element extends MkElement<${pascal}Instance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return create${pascal}(this, options);
  }
}

export const define${pascal} = () => defineElement('mk-${name}', Mk${pascal}Element);
`,
  [`src/components/${name}/react.tsx`]: `'use client';

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useIsomorphicLayoutEffect } from '../../react/use-recipe';
import { create${pascal}, type ${pascal}Options } from './engine';

export interface ${pascal}Props extends ${pascal}Options {
  className?: string;
  style?: CSSProperties;
  unstyled?: boolean;
  children?: ReactNode;
}

export function ${pascal}({ className, style, unstyled, children, ...options }: ${pascal}Props) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const instance = create${pascal}(ref.current, options);
    return () => instance.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const classes = [unstyled ? null : 'mk-${name}', className].filter(Boolean).join(' ');
  return (
    <div ref={ref} className={classes || undefined} style={style}>
      {children}
    </div>
  );
}
`,
  [`src/components/${name}/README.md`]: `# ${name}

Qué hace, en una frase.

Origen: archivo del kit y parámetros (tiempos, curvas).

## HTML / Astro

\`\`\`html
<mk-${name}></mk-${name}>
<script>
  import { defineElements } from '@yewdiel21/motion-kit/elements';
  defineElements(['mk-${name}']);
</script>
\`\`\`

## React

\`\`\`tsx
<${pascal} />
\`\`\`

## Opciones

| Opción | Atributo | Por defecto | Qué hace |
|---|---|---|---|

## Variables CSS

\`--mk-${name}-radius\`

## Accesibilidad

Roles, foco y teclado. Con movimiento reducido…
`,
  [`test/components/${name}.test.ts`]: `import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { create${pascal} } from '../../src/components/${name}/engine';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('${name}', () => {
  for (const reduced of [false, true]) {
    test(\`destroy() leaves the markup as it was\${reduced ? ' (reduced)' : ''}\`, () => {
      media.reduced = reduced;
      const root = mount('<div class="mk-${name}"></div>').firstElementChild as HTMLElement;
      const before = root.outerHTML;
      const instance = create${pascal}(root);
      expect(root.hasAttribute('data-mk-ready')).toBe(true);
      instance.destroy();
      instance.destroy();
      expect(root.outerHTML).toBe(before);
    });
  }
});
`,
};

const demos = {
  [`src/demos/${name}/Vanilla.astro`]: `---
---

<mk-${name} class="mk-${name}">${pascal}</mk-${name}>
`,
  [`src/demos/${name}/React.tsx`]: `import { ${pascal} } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  return <${pascal}>${pascal}</${pascal}>;
}
`,
};

const write = (base, map) => {
  for (const [file, content] of Object.entries(map)) {
    const target = join(base, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    process.stdout.write(`  + ${file}\n`);
  }
};

const insert = (file, marker, line) => {
  const path = join(PKG, file);
  const source = readFileSync(path, 'utf8');
  if (!source.includes(marker)) fail(`${file} has no "${marker}" marker`);
  writeFileSync(path, source.replace(marker, `${line}\n${marker}`));
};
const append = (file, line) => {
  const path = join(PKG, file);
  writeFileSync(path, `${readFileSync(path, 'utf8').trimEnd()}\n${line}\n`);
};

write(PKG, files);
if (existsSync(PLAYGROUND)) write(PLAYGROUND, demos);

insert('src/elements/index.ts', '// new-component:imports', `import { Mk${pascal}Element } from '../components/${name}/element';`);
insert('src/elements/index.ts', '// new-component:exports', `export { Mk${pascal}Element } from '../components/${name}/element';`);
insert('src/elements/index.ts', '  // new-component:entries', `  'mk-${name}': Mk${pascal}Element,`);
append('src/index.ts', `export { create${pascal}, type ${pascal}Options, type ${pascal}Instance } from './components/${name}/engine';`);
append('src/react/index.ts', `export { ${pascal}, type ${pascal}Props } from '../components/${name}/react';`);

registry.entries[name] = {
  kind: 'component',
  description: `${pascal} component (describe it).`,
  files: [`components/${name}/engine.ts`, `components/${name}/${name}.css`, `components/${name}/README.md`],
  element: `components/${name}/element.ts`,
  react: `components/${name}/react.tsx`,
  since,
};
const json = JSON.stringify(registry, null, 2)
  .replace(/"files": \[\n([\s\S]*?)\n\s*\]/g, (_, inner) => `"files": [${inner.split('\n').map((l) => l.trim()).join(' ')}]`)
  .replace(/"css": \[\n([\s\S]*?)\n\s*\]/g, (_, inner) => `"css": [${inner.split('\n').map((l) => l.trim()).join(' ')}]`);
writeFileSync(registryPath, `${json}\n`);

const errors = checkRegistry(PKG);
if (errors.length) fail(`registry check failed:\n  ${errors.join('\n  ')}`);
process.stdout.write(`\nmk-${name} ready (since ${since}). Next: write the engine, fill the README, run pnpm test.\n`);

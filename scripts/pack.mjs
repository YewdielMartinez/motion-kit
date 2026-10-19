// Build the package and write release/yewdiel21-motion-kit-<version>.tgz
// (a self-contained file you can carry to any project: npm i ./vendor/<file>.tgz).
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'release');
mkdirSync(out, { recursive: true });
execSync(`pnpm pack --pack-destination "${out}"`, { cwd: join(root, 'packages', 'motion-kit'), stdio: 'inherit' });

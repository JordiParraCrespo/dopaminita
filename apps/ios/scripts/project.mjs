/**
 * Writes the Xcode project: what the root `.env` says about it goes in
 * `Config/Local.xcconfig`, and XcodeGen does the rest from `project.yml`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { localConfig } from './xcconfig.mjs';

const ios = join(dirname(fileURLToPath(import.meta.url)), '..');

// Neither takes the place of a variable that is there already, so the first wins.
for (const file of ['.env.local', '.env']) {
  const path = join(ios, '../..', file);
  if (existsSync(path)) process.loadEnvFile(path);
}

writeFileSync(join(ios, 'Config/Local.xcconfig'), localConfig(process.env));

const { error, status } = spawnSync('xcodegen', ['generate'], { cwd: ios, stdio: 'inherit' });
if (error?.code === 'ENOENT') {
  console.error('XcodeGen writes the project and is not installed: `brew install xcodegen`.');
}
process.exit(status ?? 1);

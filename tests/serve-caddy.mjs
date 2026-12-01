import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = process.env.TEST_PORT || '8080';
const containerName = `julianvmodesto-test-caddy-${process.pid}`;

const child = spawn(
  'docker',
  [
    'run',
    '--rm',
    '--name',
    containerName,
    '-e',
    `PORT=${port}`,
    '-p',
    `127.0.0.1:${port}:${port}`,
    '-v',
    `${resolve(rootDir, 'Caddyfile')}:/etc/caddy/Caddyfile:ro`,
    '-v',
    `${resolve(rootDir, 'static')}:/site:ro`,
    'caddy:2-alpine',
  ],
  { stdio: 'inherit' },
);

let cleanedUp = false;
function cleanup() {
  if (cleanedUp) return;
  cleanedUp = true;
  spawnSync('docker', ['rm', '-f', containerName], { stdio: 'ignore' });
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    cleanup();
    process.exit(0);
  });
}

process.on('exit', cleanup);

child.on('exit', (code) => {
  cleanedUp = true;
  process.exit(code ?? 0);
});

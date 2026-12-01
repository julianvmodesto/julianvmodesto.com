import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = process.env.TEST_PORT || '8080';
const imageName = 'julianvmodesto-test';
const containerName = `julianvmodesto-test-caddy-${process.pid}`;

const build = spawnSync('docker', ['build', '-t', imageName, rootDir], {
  stdio: 'inherit',
});
if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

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
    imageName,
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

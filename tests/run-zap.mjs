import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

const port = 3103;
const local = `http://127.0.0.1:${port}`;
const evidence = resolve('docs/final/evidencias');
const preview = spawn(
  process.execPath,
  [
    'node_modules/vite/bin/vite.js',
    'preview',
    '--host',
    '0.0.0.0',
    '--port',
    String(port),
    '--strictPort',
  ],
  {
    stdio: 'inherit',
    env: { ...process.env, __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS: 'host.docker.internal' },
  },
);
try {
  const deadline = Date.now() + 10000;
  for (;;) {
    if (preview.exitCode !== null || Date.now() > deadline)
      throw Error('Inicia con npm run build y deja libre el puerto 3103.');
    const response = await fetch(local).catch(() => null);
    if (response?.ok) break;
    await wait(200);
  }
  mkdirSync(evidence, { recursive: true });
  const scan = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--mount',
      `type=bind,source=${evidence},target=/zap/wrk`,
      'ghcr.io/zaproxy/zaproxy@sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c',
      'zap-baseline.py',
      '-t',
      `http://host.docker.internal:${port}/`,
      '-m',
      '1',
      '-T',
      '3',
      '-r',
      'zap.html',
      '-J',
      'zap.json',
      '-s',
    ],
    { stdio: 'inherit' },
  );
  if (scan.error) throw scan.error;
  process.exitCode = scan.status ?? 1;
} finally {
  preview.kill();
}

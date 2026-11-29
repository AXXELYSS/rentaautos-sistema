import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const url = new URL(process.env.RENTA_QA_SUPABASE_URL);
if (url.hostname !== '127.0.0.1')
  throw Error('La prueba de carga usa el entorno local de Supabase.');
const key = process.env.RENTA_QA_SUPABASE_PUBLIC;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url.href, process.env.RENTA_QA_SUPABASE_ADMIN, options);
const client = createClient(url.href, key, options);
const email = `carga-${randomUUID()}@example.com`;
const password = `Renta-${randomUUID()}!`;
const account = await admin.auth.admin.createUser({ email, password, email_confirm: true });
if (account.error) throw account.error;
try {
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  const vehicle = await client
    .from('rental_autos')
    .insert({ placa: 'KQA-120', marca: 'Toyota', modelo: 'Yaris', anio: 2023, tarifa_diaria: 120 })
    .select('id')
    .single();
  if (vehicle.error) throw vehicle.error;
  const date = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const evidence = resolve('docs/final/evidencias');
  mkdirSync(evidence, { recursive: true });
  const run = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--env',
      'QUOTE_URL',
      '--env',
      'PUBLIC_KEY',
      '--env',
      'ACCESS_TOKEN',
      '--env',
      'QUOTE_PAYLOAD',
      '--mount',
      `type=bind,source=${evidence},target=/evidence`,
      '--mount',
      `type=bind,source=${resolve('tests/load')},target=/scripts,readonly`,
      'grafana/k6@sha256:3d8e5c7f1d53ec59408c2ffbd9943602a0985ffcbd4a2430ec00f3ffca89796e',
      'run',
      '--summary-export=/evidence/k6.json',
      '/scripts/quote.js',
    ],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        QUOTE_URL: `http://host.docker.internal:${url.port}/rest/v1/rpc/rental_quote_edit`,
        PUBLIC_KEY: key,
        ACCESS_TOKEN: signIn.data.session.access_token,
        QUOTE_PAYLOAD: JSON.stringify({
          p_auto_id: vehicle.data.id,
          p_inicio: date(2),
          p_fin: date(4),
        }),
      },
    },
  );
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
} finally {
  const result = await admin.auth.admin.deleteUser(account.data.user.id);
  if (result.error) throw result.error;
}

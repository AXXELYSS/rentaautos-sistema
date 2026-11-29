import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, test as base, type Page } from '@playwright/test';
import type { Database } from '../../client/database.types';

const url = process.env.RENTA_QA_SUPABASE_URL!;
const publicKey = process.env.RENTA_QA_SUPABASE_PUBLIC!;
if (!url || new URL(url).hostname !== '127.0.0.1') throw Error('Usa la suite con Supabase local.');
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient<Database>(url, process.env.RENTA_QA_SUPABASE_ADMIN!, options);
export const environment = { url, publicKey };

async function createOffice() {
  const id = randomUUID();
  const email = `qa-${id}@example.com`;
  const password = `Renta-${id}!`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw Error(error?.message || 'Auth no devolvió el usuario de prueba.');
  const userId = data.user.id;
  const client = createClient<Database>(url, publicKey, options);
  async function remove() {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw error;
  }
  const session = await client.auth.signInWithPassword({ email, password });
  if (session.error) {
    await remove();
    throw session.error;
  }
  return { email, password, client, remove };
}

type Office = Awaited<ReturnType<typeof createOffice>>;
export const test = base.extend<{ office: Office; other: Office }>({
  office: async ({}, use) => {
    const office = await createOffice();
    try {
      await use(office);
    } finally {
      await office.remove();
    }
  },
  other: async ({}, use) => {
    const office = await createOffice();
    try {
      await use(office);
    } finally {
      await office.remove();
    }
  },
});

export async function login(page: Page, office: Office, path = '/') {
  await page.goto(path);
  await page.getByLabel('Correo electrónico').fill(office.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(office.password);
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.getByText('Oficina conectada')).toBeVisible();
}

export async function seedCar(office: Office, placa = 'QAQ-001') {
  const result = await office.client
    .from('rental_autos')
    .insert({
      placa,
      marca: 'Toyota',
      modelo: 'Yaris',
      anio: 2023,
      kilometraje: 10000,
      tarifa_diaria: 120,
    })
    .select('id')
    .single();
  if (result.error) throw result.error;
  return result.data.id;
}

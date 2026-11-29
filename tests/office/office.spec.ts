import { expect, type Page } from '@playwright/test';
import { addDays, today } from '../../client/domain';
import { environment, login, seedCar, test } from './fixtures';

test('dos escrituras simultáneas para las mismas fechas producen una sola reserva', async ({
  office,
}) => {
  const car = await seedCar(office);
  const reservation = {
    auto_id: car,
    cliente_nombre: 'Cliente QA',
    fecha_inicio: addDays(today(), 3),
    fecha_fin: addDays(today(), 6),
  };
  const attempts = await Promise.all(
    ['10203040', '02030405'].map((cliente_dni) =>
      office.client.from('rental_reservas').insert({ ...reservation, cliente_dni }),
    ),
  );
  expect(attempts.filter((attempt) => !attempt.error)).toHaveLength(1);
  expect(attempts.find((attempt) => attempt.error)?.error?.code).toBe('23P01');
  const stored = await office.client.from('rental_reservas').select('id').eq('auto_id', car);
  expect(stored.error).toBeNull();
  expect(stored.data).toHaveLength(1);
});

test('la carga de oficina incluye vehículos más allá del límite de una respuesta', async ({
  page,
  office,
}) => {
  const vehicles = Array.from({ length: 1001 }, (_, i) => ({
    placa: `QA${i < 1000 ? 'S' : 'T'}-${String(i % 1000).padStart(3, '0')}`,
    marca: 'Toyota',
    modelo: 'Yaris',
    anio: 2023,
    tarifa_diaria: 120,
  }));
  const result = await office.client.from('rental_autos').insert(vehicles);
  expect(result.error).toBeNull();
  await login(page, office, '/#flota');
  await expect(page.getByText('1001 vehículos', { exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Buscar marca, modelo o placa' }).fill('QAT-000');
  await expect(page.locator('.car-table tbody tr')).toHaveCount(1);
  await expect(page.locator('.car-table tbody tr')).toContainText('QAT-000');
});

async function booking(page: Page, name: string, dni: string) {
  await page.getByRole('link', { name: 'Reservas', exact: true }).click();
  await page.getByRole('button', { name: 'Nueva reserva', exact: true }).click();
  await page.getByLabel('Fecha de devolución').fill(addDays(today(), 2));
  await page.getByLabel('Nombre completo').fill(name);
  await page.getByLabel('DNI', { exact: true }).fill(dni);
  await expect(page.locator('.quote-box')).toContainText('240');
  await page.getByRole('button', { name: 'Crear reserva', exact: true }).click();
  const row = page.locator('.reservation-table tbody tr').filter({ hasText: name });
  await row.getByRole('button', { name: 'Ver detalle' }).click();
  return row;
}

async function pay(page: Page, amount: string, action = 'Guardar pago') {
  await page.getByLabel('Importe (S/)', { exact: true }).fill(amount);
  await page.getByRole('button', { name: action, exact: true }).click();
}

test('ACE-01 el operador completa un alquiler persistente y emite el comprobante', async ({
  page,
  office,
}, info) => {
  await login(page, office);
  await expect(page.getByRole('heading', { name: 'Tu flota comienza aquí' })).toBeVisible();
  await page.getByRole('button', { name: 'Agregar vehículo', exact: true }).click();
  await page.getByLabel('Placa', { exact: true }).fill('QAQ-101');
  await page.getByLabel('Marca', { exact: true }).fill('Toyota');
  await page.getByLabel('Modelo', { exact: true }).fill('Yaris');
  await page.getByLabel('Tarifa diaria (S/)').fill('120');
  await page.getByRole('button', { name: 'Guardar vehículo' }).click();
  await expect(page.getByRole('button', { name: 'Nueva reserva', exact: true })).toBeEnabled();
  const row = await booking(page, 'Cliente prueba final', '01020304');
  await page.getByRole('button', { name: 'Pagos', exact: true }).click();
  await pay(page, '100');
  await expect(page.locator('.payment-summary>div').nth(2)).toContainText('140');
  await page.getByRole('button', { name: 'Registrar entrega', exact: true }).click();
  await page.getByLabel('Kilometraje de entrega').fill('10000');
  await page.getByLabel('Combustible (%)').fill('80');
  await page.getByRole('button', { name: 'Guardar entrega' }).click();
  await expect(page.getByRole('heading', { name: 'Entrega registrada' })).toBeVisible();
  await page.getByLabel('Kilometraje de devolución').fill('10070');
  await page.getByLabel('Combustible (%)').fill('60');
  await page.getByRole('button', { name: 'Guardar devolución' }).click();
  await expect(row).toContainText('Finalizada');
  await page.reload();
  await expect(page.getByText('Oficina conectada')).toBeVisible();
  await row.getByRole('button', { name: 'Ver detalle' }).click();
  await page.getByRole('button', { name: 'Entrega y devolución', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Devolución registrada' })).toBeVisible();
  await page.getByRole('button', { name: 'Pagos', exact: true }).click();
  await pay(page, '140');
  await expect(page.locator('.payment-state')).toHaveText('Pagado');
  await page.getByRole('button', { name: 'Comprobante', exact: true }).click();
  const receipt = page.locator('.receipt');
  await expect(receipt).toContainText('QAQ-101');
  await expect(receipt).toContainText('240.00');
  await expect(receipt).toContainText('01020304');
  await page.screenshot({ path: info.outputPath('ACE-01-comprobante.png') });
});

test('ACE-02 cancelar con adelanto libera las fechas y conserva el reembolso', async ({
  page,
  office,
}, info) => {
  await seedCar(office);
  await login(page, office);
  const row = await booking(page, 'Cliente cancelación QA', '87654321');
  await page.getByRole('button', { name: 'Pagos', exact: true }).click();
  await pay(page, '90');
  await expect(page.locator('.payment-state')).toHaveText('Adelanto');
  await page.getByRole('button', { name: 'Cancelar reserva', exact: true }).click();
  await page.getByRole('button', { name: 'Sí, cancelar reserva' }).click();
  await expect(row).toContainText('Cancelada');
  await expect(page.locator('.payment-state')).toHaveText('Reembolso pendiente');
  await pay(page, '90', 'Guardar reembolso');
  await expect(page.locator('.payment-state')).toHaveText('Sin saldo');
  await expect(page.locator('.payment-history>div')).toHaveCount(2);
  await page.screenshot({ path: info.outputPath('ACE-02-reembolso.png') });
  await page.getByRole('button', { name: 'Cerrar ventana' }).click();
  const replacement = await booking(page, 'Cliente reemplazo QA', '98765432');
  await expect(replacement).toContainText('Activa');
});

test('SEG-01 la oficina exige sesión y la API rechaza lecturas anónimas', async ({
  page,
  request,
}, info) => {
  await page.goto('/#reservas');
  await expect(page.getByRole('heading', { name: 'Acceso a la oficina' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nueva reserva' })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('SEG-01-acceso.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: info.outputPath('SEG-01-acceso-movil.png') });
  for (const table of ['rental_autos', 'rental_reservas', 'rental_pagos', 'rental_inspecciones']) {
    const response = await request.get(`${environment.url}/rest/v1/${table}?select=id&limit=1`, {
      headers: { apikey: environment.publicKey },
    });
    expect([401, 403], table).toContain(response.status());
  }
});

test('SEG-02 la oficina B no lee ni modifica el vehículo de A', async ({ office, other }) => {
  const id = await seedCar(office);
  const samePlate = await seedCar(other);
  expect(samePlate).not.toBe(id);
  const read = await other.client.from('rental_autos').select('id').eq('id', id);
  expect(read.error).toBeNull();
  expect(read.data).toEqual([]);
  const write = await other.client
    .from('rental_autos')
    .update({ tarifa_diaria: 999 })
    .eq('id', id)
    .select('id');
  expect(write.error).toBeNull();
  expect(write.data).toEqual([]);
  const ownerRead = await office.client
    .from('rental_autos')
    .select('tarifa_diaria')
    .eq('id', id)
    .single();
  expect(ownerRead.data?.tarifa_diaria).toBe(120);
});

test('una actualización fallida conserva la última lectura y permite reintentar', async ({
  page,
  office,
}) => {
  await seedCar(office);
  await login(page, office, '/#flota');
  await expect(page.locator('.car-table')).toContainText('QAQ-001');
  const route = '**/rest/v1/rental_autos?**';
  await page.route(route, (request) => request.abort());
  await page.getByRole('button', { name: 'Actualizar datos' }).click();
  await expect(page.getByText('Última actualización', { exact: false })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator('.car-table')).toContainText('QAQ-001');
  await page.unroute(route);
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Oficina conectada')).toBeVisible();
});

test('recuperación de contraseña desde un correo local y cierre de sesión', async ({
  page,
  office,
  request,
}) => {
  const mailpit = process.env.RENTA_QA_MAILPIT!;
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill(office.email);
  await page.getByRole('button', { name: 'Olvidé mi contraseña' }).click();
  await expect(page.getByLabel('Contraseña', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Enviar enlace' }).click();
  await expect(page.getByText('Si el correo está registrado', { exact: false })).toBeVisible();
  let messageId: string | undefined;
  await expect
    .poll(async () => {
      const result = await request.get(`${mailpit}/api/v1/search`, {
        params: { query: `to:${office.email}` },
      });
      messageId = (await result.json()).messages?.[0]?.ID;
      return Boolean(messageId);
    })
    .toBeTruthy();
  const message = await request.get(`${mailpit}/api/v1/message/${messageId}`);
  const { HTML } = await message.json();
  const link = HTML.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/)?.[1].replaceAll('&amp;', '&');
  if (!link || new URL(link).hostname !== '127.0.0.1')
    throw Error('Mailpit no devolvió un enlace local de recuperación.');
  await page.goto(link);
  await expect(page.getByRole('heading', { name: 'Establece una contraseña nueva' })).toBeVisible();
  const password = office.password + 'Nueva';
  await page.getByLabel('Contraseña nueva', { exact: true }).fill(password);
  await page.getByLabel('Confirmar contraseña').fill(password);
  await page.getByRole('button', { name: 'Guardar contraseña' }).click();
  await expect(page.getByText('Oficina conectada')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Acceso a la oficina' })).toBeVisible();
  await login(page, { ...office, password });
  await request.delete(`${mailpit}/api/v1/message/${messageId}`);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, paymentSummary, today, type Payment, type Reservation } from '../client/domain';
import { bookingErrors, inspectionErrors, paymentErrors, validDate } from '../client/validation';
import { localQuote } from '../client/operations';

const day = today();
const input = {
  auto_id: 'a',
  cliente_nombre: 'Cliente QA',
  cliente_dni: '01234567',
  fecha_inicio: addDays(day, 1),
  fecha_fin: addDays(day, 4),
};
const reservation: Reservation = {
  id: 'r',
  ...input,
  estado: 'activa',
  total: 360.3,
  tarifa_aplicada: 120.1,
  created_at: new Date().toISOString(),
};
const charge: Payment = {
  id: 'p',
  reserva_id: 'r',
  tipo: 'pago',
  monto: 100.2,
  metodo: 'yape',
  referencia: '',
  fecha_pago: day,
  created_at: reservation.created_at,
};

for (const [dni, ok] of [
  ['1234567', false],
  ['01234567', true],
  ['123456789', false],
  ['AB123456', false],
] as const) {
  test(`UNI-01 DNI ${dni}`, () => {
    assert.equal(Boolean(bookingErrors({ ...input, cliente_dni: dni }).cliente_dni), !ok);
  });
}

test('UNI-02 saldo con pago, reembolso y un pago de otra reserva', () => {
  const payments: Payment[] = [
    charge,
    { ...charge, tipo: 'reembolso', monto: 20.05 },
    { ...charge, reserva_id: 'otro' },
  ];
  assert.deepEqual(paymentSummary(reservation, payments), {
    received: 80.15,
    pending: 280.15,
    refund: 0,
    label: 'Adelanto',
  });
  assert.deepEqual(paymentSummary({ ...reservation, estado: 'cancelada' }, payments), {
    received: 80.15,
    pending: 0,
    refund: 80.15,
    label: 'Reembolso pendiente',
  });
});

test('REG-02 sobrepago por un céntimo y pago exacto', () => {
  assert.equal(paymentErrors({ ...charge, monto: 260 }, 260).monto, undefined);
  assert.match(paymentErrors({ ...charge, monto: 260.01 }, 260).monto, /supera el saldo/);
});

test('fecha inexistente y fecha bisiesta', () => {
  assert.equal(validDate('2025-02-29'), false);
  assert.equal(validDate('2028-02-29'), true);
});

test('combustible en los límites y fuera del rango', () => {
  const inspection = {
    reserva_id: 'r',
    tipo: 'salida',
    kilometraje: 100,
    observaciones: '',
  } as const;
  for (const combustible of [0, 100])
    assert.deepEqual(inspectionErrors({ ...inspection, combustible }, 100), {});
  for (const combustible of [-1, 101])
    assert.match(inspectionErrors({ ...inspection, combustible }, 100).combustible, /0 a 100/);
});

test('REG-01 cotización rechaza contención y admite fechas disjuntas', () => {
  const autos = [
    {
      id: 'a',
      placa: 'QAQ-001',
      marca: 'Toyota',
      modelo: 'Yaris',
      anio: 2022,
      tarifa_diaria: 120.1,
      estado: 'disponible',
      kilometraje: 0,
    },
  ] as const;
  const data = { autos: [...autos], reservas: [reservation], pagos: [], inspecciones: [] };
  assert.throws(
    () => localQuote('a', addDays(day, 2), addDays(day, 3), data),
    /ya tiene una reserva/,
  );
  assert.deepEqual(localQuote('a', addDays(day, 5), addDays(day, 8), data), {
    dias: 3,
    total: 360.3,
    tarifa_diaria: 120.1,
  });
});

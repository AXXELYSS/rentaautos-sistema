# Rentaautos

Aplicación para operar una oficina de alquiler de vehículos. TypeScript, React y Supabase Auth/PostgreSQL. Cada cuenta administra su propia flota, reservas, pagos e inspecciones. La oficina conserva los datos en la base y abre con autenticación.

## Empezar en Windows

Con Node.js 22.14 o posterior y Docker Desktop abierto, ejecuta desde la carpeta del proyecto:

```powershell
npm.cmd ci
npm.cmd run db:local
npm.cmd run dev
```

Abre **http://127.0.0.1:3000**. La [guía de uso](GUIA_USO.md) incluye instalación, creación de la primera cuenta, conexión con Supabase alojado y solución de problemas.

## Pruebas y sustentación

- `npm.cmd test` ejecuta las unitarias y los flujos de interfaz con datos controlados.
- `npm.cmd run test:office` comprueba la aplicación autenticada ante Supabase local.
- `npm.cmd run test:sql` verifica la integración con PostgreSQL y revierte los datos de cada ejecución.
- `npm.cmd run test:perf` mide la RPC de cotización con k6 en Docker.
- `npm.cmd run build` y `npm.cmd run test:zap` preparan y escanean pasivamente la vista previa local.
- `npm.cmd audit --json` consulta avisos de dependencias directas y transitivas.

Consulta el [índice de la evaluación final](docs/final/LEEME.md) para el informe, la matriz de casos, las evidencias y el guion de exposición.

## Reglas operativas

El precio es la tarifa diaria acordada por la diferencia de días. Una reserva del 10 al 13 cobra tres días y ocupa ambos extremos del calendario. PostgreSQL recalcula el total y evita solapamientos. Antes de la entrega se pueden corregir fechas, vehículo y cliente. La devolución requiere una entrega previa, actualiza el odómetro y finaliza el alquiler.

Los pagos y reembolsos quedan en un historial. El saldo se calcula sobre el cobro neto y permanece consultable después de la devolución. El comprobante de reserva se puede imprimir o guardar desde el navegador.

## Repositorio

- `client/` contiene el espacio de trabajo, autenticación, reglas de interfaz y configuración de Supabase.
- `supabase/migrations/` contiene el esquema reproducible. `supabase/tests/` contiene verificaciones transaccionales.
- `tests/` y `e2e/` contienen pruebas y sus ejecutores.
- `legacy/laravel/` y `docs/evidencias/` conservan la versión y el informe de la evaluación parcial.

# Instalación y uso de Rentaautos en Windows

Abre PowerShell dentro de la carpeta que contiene `package.json`. Los comandos usan `npm.cmd` para funcionar también cuando PowerShell bloquea la ejecución de `npm.ps1`.

## Instalar la oficina con Supabase local

Necesitas Node.js 22.14 o posterior, Docker Desktop activo y conexión a Internet para la primera descarga. Microsoft Edge se utiliza para las pruebas de navegador.

```powershell
node --version
docker info
npm.cmd ci
npm.cmd run db:local
npm.cmd run dev
```

La primera ejecución de Supabase descarga contenedores y aplica las migraciones de `supabase/migrations/`. El comando crea `.env.local` con la URL y la clave pública locales si el archivo todavía no existe.

1. Abre **http://127.0.0.1:3000** y pulsa **Crear cuenta nueva**.
2. Si la confirmación local está habilitada, abre **http://127.0.0.1:54324**, selecciona el correo en Mailpit y sigue el enlace. Si el alta inicia sesión directamente, puedes abrir la oficina de inmediato.
3. Inicia sesión y agrega el primer vehículo. La flota de una oficina nueva empieza vacía.
4. Recarga o vuelve a iniciar sesión para recuperar tus registros de la misma base.

Para volver otro día, abre Docker Desktop y ejecuta `npm.cmd run db:local` y `npm.cmd run dev`. La base local guarda los registros en volúmenes de Docker. Detén Vite con `Ctrl+C`. Para apagar Supabase conservando los volúmenes, ejecuta `npx.cmd --yes supabase@3.4.0 stop`.

## Conectar Supabase alojado

Para una oficina accesible desde otros equipos, el responsable del proyecto Supabase facilita la URL y la **clave pública**. Copia `.env.example` a `.env.local` y completa ambas variables.

```dotenv
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=PEGA_AQUI_LA_CLAVE_PUBLICA
```

Aplica las migraciones de `supabase/migrations/` en orden si el proyecto es nuevo. En **Authentication → URL Configuration**, configura la URL del frontend y las redirecciones exactas para confirmación y recuperación. Compila con `npm.cmd run build` y sirve `dist/client` con HTTPS. Reproduce en el hosting las cabeceras definidas en `vite.config.js`, con el origen de tu instancia de Supabase en `connect-src`. Usa `npm.cmd start` para revisar la compilación en el equipo de desarrollo.

Los archivos `.env.local` se excluyen del repositorio. Las claves `service_role`, las claves secretas y la contraseña de la base deben permanecer en el entorno del responsable. Separar una oficina por cuenta es el alcance de esta versión.

### Publicar en Vercel

El repositorio incluye la configuración de Vercel para compilar con `npm run build` y servir `dist/client`. Configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en el entorno de producción de Vercel antes de desplegar. `vercel.json` permite el origen de Supabase de Rentaautos. Si usas otra instancia, actualiza también el origen de `connect-src`.

Agrega la URL pública de Vercel en las redirecciones permitidas de Supabase Authentication para que los enlaces de confirmación y recuperación vuelvan a la oficina publicada.

## Operar la oficina

| Necesidad | Acción |
| --- | --- |
| Preparar la flota | **Mi flota → Agregar vehículo**. Registra placa, tarifa y odómetro. |
| Confirmar disponibilidad y precio | **Nueva reserva**. Elige fechas, vehículo y cliente con DNI de ocho dígitos. |
| Corregir una reserva | **Ver detalle → Editar reserva** antes de registrar la entrega. |
| Registrar salida y retorno | **Ver detalle → Entrega y devolución**. Registra kilometraje, combustible y observaciones. |
| Dar seguimiento al saldo | Pulsa **Por cobrar** en el resumen. Abre una reserva y usa **Pagos**. |
| Cancelar con adelanto | Cancela antes de entregar y registra el reembolso en el detalle. |
| Emitir el comprobante | **Ver detalle → Comprobante → Imprimir comprobante**. El navegador permite guardar en PDF. |
| Recuperar acceso | **Olvidé mi contraseña** en la pantalla de inicio de sesión. |
| Volver a consultar el servidor | Botón **Actualizar datos**. Si falla, el aviso indica la última actualización válida. |

El registro del pago refleja dinero que el operador ya recibió mediante el método elegido. El comprobante de reserva resume el alquiler y sus pagos.

## Repetir pruebas

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run test:office
npm.cmd run test:sql
npm.cmd run test:perf
npm.cmd run build
npm.cmd run test:zap
npm.cmd audit --json
```

`test:office`, `test:sql` y `test:perf` utilizan la base local. `test:zap` revisa la vista previa local en Docker. Los puertos 3101, 3102 y 3103 se reservan para ejecución de pruebas. Los comandos de Playwright escriben en `test-results/`. k6 y ZAP guardan sus reportes en `docs/final/evidencias/`.

Para practicar con ejemplos desechables, usa `npm.cmd run dev:demo`. La aplicación habitual es la oficina autenticada, con `npm.cmd run dev`.

## Problemas comunes

- **Docker aún no responde.** Abre Docker Desktop, espera a que arranque el motor y repite `npm.cmd run db:local`.
- **Falta configuración.** Comprueba que `.env.local` esté al lado de `package.json`. Reinicia Vite después de editarlo.
- **El puerto 3000 está ocupado.** Detén la otra instancia. Usa la URL permitida en Authentication para los enlaces de correo.
- **El correo local no aparece.** Revisa Mailpit en el puerto 54324 y verifica el correo de destino. En Supabase alojado, revisa la configuración de correo del proyecto.

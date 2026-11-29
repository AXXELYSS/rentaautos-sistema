# Protocolo y catálogo de casos

Preparación común. Usar la fecha local de negocio de Lima (D0) y datos ficticios. `D+n` significa n días después de D0. En SQL el caso crea su propia oficina dentro de una transacción. Playwright usa contextos separados. Para la suite de oficina, las cuentas temporales se autentican contra Supabase local y se eliminan al terminar. El término «aceptación» describe escenarios desde el rol de operador evaluados contra criterios acordados para el proyecto académico.

## Trazabilidad de requisitos

| ID | Requisito verificable | Riesgo principal | Casos |
| --- | --- | --- | --- |
| RF-01 | Agregar vehículos y consultar flota e historial | Inventario incorrecto | ACE-01 |
| RF-02 | Validar al cliente y calcular tarifa, duración y disponibilidad de la reserva | DNI incorrecto, precio alterado o doble reserva | UNI-01, INT-01, FUN-02, REG-01 |
| RF-03 | Editar una reserva activa antes de entregar | Perder el precio acordado o aceptar un conflicto | FUN-01 |
| RF-04 | Registrar entrega y devolución, cerrar el alquiler y actualizar km | Vehículo ocupado liberado antes de tiempo | INT-02, ACE-01 |
| RF-05 | Registrar pagos y reembolsos con saldo e historial | Sobrepago y pérdida de trazabilidad | UNI-02, REG-02, ACE-02 |
| RF-06 | Emitir comprobante y consultar el saldo al cierre | Comprobante incongruente con lo cobrado | ACE-01 |
| RNF-01 | Cotización responde con p95 inferior a 250 ms con 1 VU y 500 ms con 12 VU en el escenario local | Respuesta lenta al atender | NF-01, NF-02 |
| RNF-02 | Menos de 1 % de errores HTTP en ambos escenarios locales | Operaciones indisponibles | NF-01, NF-02 |
| RNF-03 | Datos accesibles solo con autenticación y pertenencia | Exposición de DNI, cobros y datos de flota | SEG-01, SEG-02 |
| RNF-04 | Acciones esenciales utilizables en móvil y con teclado | Imposibilidad de completar un registro | Regresión complementaria a 390, 768 y 1440 px |

## UNI-01 · Formato y longitud del DNI

- **Requisito y prioridad** RF-02, alta.
- **Objetivo y técnica** Aislar la función `bookingErrors`. Particiones por formato y valores frontera alrededor de ocho caracteres.
- **Precondición y datos** Vehículo presente, cliente válido, fechas D+1 y D+4. DNI `1234567`, `01234567`, `123456789` y `AB123456`.
- **Pasos** Mantener vehículo, nombre y fechas fijos. Llamar a la función con cada DNI. Consultar la presencia de error en `cliente_dni`.
- **Esperado** Solo se acepta `01234567`, con el cero inicial intacto.
- **Evidencia** Cuatro casos parametrizados en `tests/domain.test.ts` y `evidencias/unitarias.txt`.

## UNI-02 · Cálculo de saldo y reembolso

- **Requisito y prioridad** RF-05, alta.
- **Objetivo y técnica** Comprobar aritmética monetaria y estados en una función pura.
- **Precondición y datos** Reserva de S/360.30, pago S/100.20, reembolso S/20.05 y un pago que pertenece a otra reserva.
- **Pasos** Ejecutar `paymentSummary` con reserva activa. Repetir con estado cancelada.
- **Esperado** Activa con S/80.15 cobrados y S/280.15 pendientes. Cancelada con saldo a cobrar cero y S/80.15 por reembolsar. El pago ajeno queda excluido.
- **Evidencia** `tests/domain.test.ts` y `evidencias/unitarias.txt`.

## INT-01 · Cotización y total en PostgreSQL

- **Requisito y prioridad** RF-02, crítica.
- **Objetivo y técnica** Integrar la función de cotización, el disparador y la tabla de reservas.
- **Precondición y datos** Esquema migrado, rol autenticado, auto disponible de S/150.25 por día y tres días de diferencia.
- **Pasos** Consultar `rental_quote`. Insertar la reserva de prueba pasando 1 como total. Leer la fila insertada.
- **Esperado** La cotización y la fila devuelven S/450.75. La transacción se revierte.
- **Evidencia** `supabase/tests/rental.sql` y `evidencias/sql.txt`.

## INT-02 · Devolución, estado y odómetro

- **Requisito y prioridad** RF-04, crítica.
- **Objetivo y técnica** Probar la integración de inspecciones, reservas y flota mediante transición de estado.
- **Precondición y datos** Reserva activa con recojo vigente, combustible entero y odómetro inicial 10 000 km.
- **Pasos** Registrar la entrega. Intentar una devolución con kilometraje inferior. Registrar devolución válida con 10 080 km. Leer reserva y vehículo.
- **Esperado** Se rechaza el kilometraje inferior. El retorno válido finaliza la reserva y deja el vehículo en 10 080 km.
- **Evidencia** `supabase/tests/operations.sql` y `evidencias/sql.txt`.

## FUN-01 · Edición de fechas y vehículo

- **Requisito y prioridad** RF-03, alta.
- **Objetivo y técnica** Caja negra por interfaz. Validar que el usuario vea el precio recalculado y conserve al cliente.
- **Precondición y datos** Entorno de práctica, reserva activa de Diego Salazar por S/450 y Honda Civic a S/180 diarios.
- **Pasos** Abrir la reserva, editar, seleccionar Honda Civic y ampliar el período a cuatro días. Guardar y leer la fila.
- **Esperado** La interfaz cotiza S/720 y guarda el nuevo auto y precio para Diego.
- **Evidencia** `e2e/operations.spec.ts` y `evidencias/playwright-flujos.txt`.

## FUN-02 · DNI largo en el formulario

- **Requisito y prioridad** RF-02, alta.
- **Objetivo y técnica** Caja negra. Comprobar que el formulario conserva el dato introducido y muestra la validación.
- **Precondición y datos** Vehículo disponible, nombre válido y DNI `123456789`.
- **Pasos** Escribir los nueve dígitos, quitar foco al campo e intentar crear la reserva.
- **Esperado** El valor conserva sus nueve dígitos. Aparece el error junto al campo y se mantiene abierto el formulario.
- **Evidencia** `fun-02-antes.txt`, `fun-02-antes-trace.zip` y `playwright-flujos.txt`.

## REG-01 · Una reserva contenida en otra

- **Requisito y prioridad** RF-02, crítica.
- **Objetivo y técnica** Proteger la corrección del defecto de contención mediante particiones de intervalos.
- **Precondición y datos** Reserva activa en [D+1, D+4], mismo vehículo para las solicitudes [D+2, D+3] y [D+5, D+8] en la prueba unitaria.
- **Pasos** Cotizar ambos intervalos. Repetir en SQL el intento de guardar una reserva contenida dentro de la reserva de esa transacción.
- **Esperado** Se rechaza contención. El intervalo disjunto se cotiza en tres días. PostgreSQL también rechaza el registro contenido.
- **Evidencia** `tests/domain.test.ts`, `supabase/tests/rental.sql` e informe de la evaluación parcial.

## REG-02 · Sobrepago por un céntimo

- **Requisito y prioridad** RF-05, crítica.
- **Objetivo y técnica** Proteger el límite del saldo con análisis de frontera.
- **Precondición y datos** Saldo S/260.00. Importe exactamente igual al saldo y saldo más un céntimo.
- **Pasos** Evaluar S/260.00 y S/260.01 en el validador. Verificar además en el navegador que un intento de S/300 con saldo S/260 presenta el error.
- **Esperado** El límite exacto se admite. Los importes superiores se rechazan.
- **Evidencia** `unitarias.txt`, `playwright-flujos.txt` y aserción complementaria de sobrepago en `operations.sql`.

## ACE-01 · Operación completa y persistencia

- **Requisito y prioridad** RF-01, RF-02, RF-04, RF-05, RF-06, crítica.
- **Objetivo y técnica** Escenario de aceptación ejecutado con Playwright usando servicios reales de la instalación local.
- **Precondición y datos** Oficina recién creada. Auto QAQ-101 a S/120 por día, cliente con DNI ficticio `01020304`, recojo D0 y devolución prevista D+2.
- **Pasos** Iniciar sesión. Agregar el auto. Crear reserva. Registrar adelanto S/100, entrega a 10 000 km y devolución a 10 070 km. Recargar, abrir la inspección guardada, registrar S/140 y abrir el comprobante.
- **Esperado** Se conserva la devolución y el alquiler finalizado. El pago total es S/240, con saldo cero. El comprobante corresponde al cliente y vehículo.
- **Evidencia** `office.spec.ts`, `playwright-oficina.txt` y `ACE-01-comprobante.png`.

## ACE-02 · Cancelación, reembolso y liberación

- **Requisito y prioridad** RF-02 y RF-05, crítica.
- **Objetivo y técnica** Escenario de aceptación con transición de Activa a Cancelada desde el rol de operador.
- **Precondición y datos** Oficina autenticada, auto QAQ-001, alquiler de S/240 y adelanto S/90.
- **Pasos** Crear reserva. Registrar adelanto. Cancelar. Registrar S/90 de reembolso, comprobar historial y crear una reserva nueva por las mismas fechas.
- **Esperado** Reserva anterior cancelada, dos movimientos de dinero, saldo cero y nueva reserva activa.
- **Evidencia** `office.spec.ts`, `playwright-oficina.txt` y `ACE-02-reembolso.png`.

## NF-01 · Línea base de cotización

- **Requisito y prioridad** RNF-01 y RNF-02, media.
- **Objetivo y técnica** Establecer referencia de latencia con un usuario virtual.
- **Precondición y datos** Docker Desktop, RPC local autenticada, un auto a S/120, intervalo libre de dos días, pausa de 200 ms por iteración.
- **Pasos** Ejecutar la fase baseline durante 10 segundos y extraer p95, errores, recuento y validaciones del cuerpo.
- **Esperado** p95 <250 ms, errores <1 %, al menos 25 solicitudes y todas con HTTP 200 y total S/240.
- **Evidencia** `tests/load/quote.js`, `evidencias/k6.json` y `k6.txt`.

## NF-02 · Cotización bajo concurrencia

- **Requisito y prioridad** RNF-01 y RNF-02, alta.
- **Objetivo y técnica** Medir la misma operación con 12 usuarios virtuales concurrentes.
- **Precondición y datos** Misma máquina, cuenta, auto, intervalo, tarifa, espera y RPC que NF-01.
- **Pasos** Lanzar la fase concurrente durante 15 segundos, con inicio a los 12 segundos. Comparar los indicadores con el objetivo y con NF-01.
- **Esperado** p95 <500 ms, errores <1 %, al menos 350 solicitudes y todas con HTTP 200 y total S/240.
- **Evidencia** `tests/load/quote.js`, `evidencias/k6.json` y `k6.txt`.

## SEG-01 · Acceso anónimo

- **Requisito y prioridad** RNF-03, crítica.
- **Objetivo y técnica** Verificación de autorización de entrada con el navegador y con peticiones de lectura.
- **Precondición y datos** Contexto nuevo sin sesión y clave pública de Supabase local.
- **Pasos** Abrir `/#reservas`. Consultar `id` en autos, reservas, pagos e inspecciones sin token de usuario.
- **Esperado** Se mantiene la pantalla de acceso. La API de cada tabla devuelve 401 o 403.
- **Evidencia** `office.spec.ts`, `playwright-oficina.txt` y `SEG-01-acceso.png`.

## SEG-02 · Separación de oficinas

- **Requisito y prioridad** RNF-03, crítica.
- **Objetivo y técnica** Comprobar permisos horizontales por RLS.
- **Precondición y datos** Dos cuentas temporales A y B. La placa QAQ-001 existe en ambas oficinas con identificadores propios.
- **Pasos** Leer el vehículo de A con las credenciales de B. Solicitar que su tarifa cambie a 999 desde B. Leer el valor con A.
- **Esperado** B obtiene cero filas al leer y al actualizar. A conserva S/120. Un HTTP exitoso con cero filas indica que RLS filtró el recurso.
- **Evidencia** `office.spec.ts`, `playwright-oficina.txt` y aserciones RLS complementarias en SQL.

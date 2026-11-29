# Guion de sustentación de Rentaautos

## Respuesta breve sobre metodología

> Usamos desarrollo iterativo e incremental con pruebas basadas en riesgos. En cada incremento definimos qué podía fallar, vinculamos criterios a requisitos y repetimos la regresión. Priorizamos la doble reserva, el cálculo de dinero y la separación entre oficinas por el impacto en la operación. Conservamos la trazabilidad de requisitos a niveles de prueba que promueve el modelo en V. El DNI de nueve dígitos es un ejemplo verificable de cómo una prueba hizo cambiar la implementación.

## Reparto propuesto

| Tramo | Responsable sugerido | Qué sustenta |
| --- | --- | --- |
| 1 | Guillermo | Problema, flujo original y actual, requisitos y enfoque iterativo. Presenta UNI-01, UNI-02, INT-01 e INT-02. |
| 2 | Eddu | Ejecuta el alquiler en pantalla y explica las pruebas funcionales, regresión y aceptación. |
| 3 | Mariano | Explica las pruebas no funcionales y de seguridad, métricas, hallazgos y límites. |

Cualquier integrante puede explicar el flujo y al menos un caso positivo y negativo. El reparto es para la exposición y se puede ajustar a la composición vigente del grupo.

## Recorrido de 4 a 5 minutos con la oficina real

Antes de exponer, abrir Docker Desktop y ejecutar `npm.cmd run db:local` y `npm.cmd run dev`. Iniciar sesión en http://127.0.0.1:3000 con una cuenta reservada para la exposición. Mantener un auto disponible en esa cuenta o registrarlo delante del docente. Usar datos ficticios, con una placa de prueba que no esté repetida en la cuenta.

1. Crear o abrir un Toyota Yaris con una tarifa de **S/120**. Verificar que esté disponible.
2. Crear reserva para **Cliente de exposición**, DNI de prueba `01020304`. Recojo hoy, devolución en dos días. La cotización debe mostrar **S/240**.
3. Abrir el detalle y registrar un adelanto de **S/100**. Mostrar el saldo de **S/140**.
4. Registrar la entrega con **10 000 km** y **80 %** de combustible. Registrar devolución con **10 070 km** y **60 %**. Explicar que el cierre registra el retorno real y conserva el importe acordado.
5. Recargar. Abrir el detalle y seleccionar **Entrega y devolución** para comprobar la inspección persistida.
6. Registrar **S/140** en Pagos. Abrir el comprobante y señalar total, cobrado y saldo cero. Mostrar la acción de impresión.
7. Si el docente pide un caso negativo, intentar un DNI de nueve dígitos en una reserva nueva. Enseñar el error de campo antes de guardar. Como respaldo, abrir la traza previa y la ejecución automatizada posterior.

Para repetir el recorrido, usar una placa distinta o elegir otro intervalo disponible. El cierre anticipado conserva el precio al que se confirmó la reserva. El comprobante es de reserva y pagos registrados.

## Comandos para defender cada grupo de pruebas

```powershell
npm.cmd run test:unit
npm.cmd run test:coverage
npm.cmd run test:sql
npm.cmd run test:e2e -- --grep FUN-02
npm.cmd run test:office -- --grep ACE-01
npm.cmd run test:office -- --grep SEG
npm.cmd run test:perf
npm.cmd run build
npm.cmd run test:zap
npm.cmd audit --json
```

Deja los reportes accesibles para sustentar resultados sin esperar una suite completa. Playwright escribe sus ejecuciones en `test-results/`. ZAP puede devolver código 2 por avisos. Clasifica cada alerta con el nivel de riesgo y la evidencia del JSON. Para abrir la traza histórica del DNI usa:

```powershell
npx.cmd playwright show-trace docs/final/evidencias/fun-02-antes-trace.zip
```

## Preguntas probables y respuestas que conviene practicar

| Pregunta | Respuesta con un ejemplo del proyecto |
| --- | --- |
| ¿Por qué no aplicaron el ciclo en V completo? | El proyecto cambió de arquitectura y creció por entregas. Las iteraciones permitieron validar cada incremento. Aprovechamos la correspondencia del modelo en V entre requisitos y niveles de prueba para conservar trazabilidad. |
| ¿En qué se basó la estrategia? | Impacto y probabilidad. Una doble reserva interrumpe una entrega, un total errado afecta dinero y una lectura entre oficinas expone DNI. Esos escenarios guiaron la prioridad. |
| ¿Qué es caja negra? | Diseñar desde la especificación y observar entrada y salida. Escribimos nueve caracteres en DNI y verificamos que aparezca un error y la reserva no avance. |
| ¿Qué significa variar el tipo de dato? | DNI se trata como texto con ocho dígitos. Probamos un texto numérico válido con cero al comienzo, valores de otra longitud y texto alfanumérico. El número matemático y el identificador conservado cumplen propósitos distintos. |
| ¿Por qué probar 7, 8 y 9? | El requisito impone exactamente 8. Probamos el valor aceptado y las dos fronteras adyacentes. Añadimos una partición que incumple el formato aun con longitud correcta. |
| ¿Cuándo sería caja blanca? | Cuando el diseño se deriva de la estructura interna, por ejemplo, si seleccionamos entradas para ejecutar las ramas activa y cancelada de paymentSummary y medimos si se recorren. |
| ¿Qué diferencia una unitaria de integración? | La unitaria aísla una función. INT-01 recorre una función, un disparador y una tabla PostgreSQL reales para probar su cooperación. |
| ¿Qué distingue funcional de aceptación? | FUN-01 comprueba la edición y su total. ACE-01 comprueba el objetivo del operador de cerrar un alquiler, cobrarlo y conservarlo al recargar. |
| ¿Qué distingue confirmar un arreglo de hacer regresión? | Reejecutar FUN-02 después de reparar demuestra la corrección del truncamiento. Mantenerlo en la suite y revisar los otros flujos detecta efectos futuros del mismo u otros cambios. |
| ¿Qué salió mal de verdad? | El formulario guardaba como ocho dígitos una entrada de nueve debido a maxlength. La traza muestra el valor esperado 123456789 y el observado 12345678. |
| ¿Cómo evidenciaron la doble reserva? | REG-01 usa un intervalo dentro de otro. Una prueba complementaria manda dos escrituras simultáneas y verifica que solo quede una fila. El bloqueo decisivo es la restricción en PostgreSQL. |
| ¿Cómo saben que guardó de verdad? | En ACE-01 recargamos el navegador, abrimos el detalle y comprobamos la inspección y el saldo que devolvió Supabase. |
| ¿Qué protege la cuenta A de la cuenta B? | Auth identifica al usuario. Las políticas RLS filtran filas por propietario. B obtuvo cero filas en lectura y actualización y A leyó su tarifa original. |
| ¿Qué significa que la API devuelva 200 con cero filas? | La consulta se ejecutó dentro de lo permitido a B y ningún registro de A quedó visible. Corroboramos en A que el valor no cambió. |
| ¿Qué hizo ZAP? | Examinó pasivamente las respuestas de la vista previa local. Se corrigieron CSP y cabeceras de aislamiento. El último JSON conserva dos reglas informativas. |
| ¿Qué aporta npm audit? | Contrasta el árbol de paquetes con avisos conocidos. En esta ejecución devolvió cero. Una revisión futura clasificaría hallazgos por severidad, CVE, CWE, EPSS y KEV cuando proceda. |
| ¿Qué son CVE, CWE, EPSS y KEV? | CVE identifica una vulnerabilidad publicada. CWE describe la clase de debilidad. EPSS estima probabilidad de explotación de un CVE. KEV recoge vulnerabilidades conocidas como explotadas. |
| ¿Qué significa p95? | Es el valor en el que cae aproximadamente el 95 % de observaciones o menos. Con 12 VU obtuvimos 4.46 ms en 888 solicitudes locales y 0 % de errores. |
| ¿El resultado con 12 VU confirma una mejora de velocidad? | Las dos fases pasaron. La diferencia pequeña puede venir de muestra, calentamiento o conexiones. La prueba fija la operación y varía concurrencia para evaluar los umbrales de esos perfiles. |
| ¿Se puede decir que soporta cualquier cantidad de usuarios? | El alcance es la RPC en red local, doce usuarios virtuales, un auto y una ventana corta. Para estimar capacidad hay que ampliar datos, concurrencia, duración y condiciones de red. |
| ¿Qué significa 100 % aprobado? | En la corrida final aprobaron todos los casos ejecutados. La cobertura de código y el alcance funcional tienen sus propias métricas y riesgos pendientes. |
| ¿Quién hizo aceptación y cuál es su alcance? | Los escenarios fueron automatizados con cuentas ficticias, criterios de negocio y servicios locales reales. La aceptación formal con operadores externos queda pendiente. |
| ¿Por qué separar los resultados de SQL y k6? | Una aserción SQL es una comprobación. Una petición de carga es una observación repetida. Reportar cada denominador preserva lo que mide cada herramienta. |
| ¿Qué pendientes profesionales reconocen? | Validar en hosting con HTTPS y correo operativo, ampliar rendimiento con datos representativos y obtener aceptación formal de usuarios. |

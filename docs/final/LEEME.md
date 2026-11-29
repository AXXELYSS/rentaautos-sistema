# Evaluación final de Rentaautos

La entrega contiene el código, el esquema de base de datos y la documentación de la sustentación. La oficina se ejecuta con datos persistentes en Supabase local. La guía raíz incluye la configuración para Supabase alojado.

| Material | Ubicación |
| --- | --- |
| Informe profesional | [Informe en Word](Informe_Rentaautos.docx) y [versión PDF](Informe_Rentaautos.pdf) |
| Diapositivas | [Sustentación en PowerPoint](Sustentacion_Rentaautos.pptx) |
| Registro de pruebas en Excel | [Matriz filtrable con resultados y evidencias](Matriz_Pruebas_Rentaautos.xlsx) |
| Matriz, precondiciones, datos, pasos y resultados esperados | [Catálogo de 14 casos](CASOS.md) |
| Recorrido, comandos y banco de preguntas | [Guion de sustentación](SUSTENTACION.md) |
| Configuración y primer acceso | [Guía de uso](../../GUIA_USO.md) |
| Esquema de la base | [Migraciones](../../supabase/migrations) |
| Evidencias | [Reportes y capturas](evidencias) |

## Resultados finales

| Ejecución | Resultado |
| --- | --- |
| Node y tsx | 9 unitarias aprobadas |
| Playwright para interfaz | 16 aprobadas |
| Playwright con Supabase local | 8 aprobadas |
| PostgreSQL | 13 y 24 aserciones, ambos scripts con rollback |
| k6 | 2 escenarios aprobados, 937 solicitudes correctas |
| ZAP Baseline | Dos avisos informativos después de ajustar cabeceras |
| npm audit | Cero avisos de vulnerabilidades conocidos en esta ejecución |

El informe y la presentación incluyen dos casos por tipo. Los 14 casos seleccionados se sustentan con los reportes, el catálogo y los scripts. El fallo de DNI previo a la corrección, su traza y el cambio Git se conservaron para mostrar la confirmación y el análisis de resultados.

## Referencias técnicas

- [ISTQB CTFL Syllabus v4.0.1](https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf), capítulos de ciclo de vida, diseño y gestión basada en riesgos.
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security), permisos por fila.
- [Grafana k6 Thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/), condiciones verificables de rendimiento.
- [ZAP Baseline Scan](https://www.zaproxy.org/docs/docker/baseline-scan/), alcance del escaneo pasivo.
- [Emil Kowalski Design Engineering Skills](https://github.com/emilkowalski/skills), criterios de interacción y movimiento reducido.
- [Repositorio de origen de Rentaautos](https://github.com/AXXELYSS/rentaautos-sistema).

# Propuesta de cambio

## Trazabilidad obligatoria

Completa cada fila con los IDs exactos y enlaces de la [matriz maestra](../specs/README.md#matriz-maestra). Si hay varios casos, incluye todas las correspondencias.

| ID obligatorio | Enlace y evidencia |
| -------------- | ------------------ |
| EP             |                    |
| FT             |                    |
| REQ            |                    |
| CA             |                    |
| TSK            |                    |
| TST            |                    |

- Rama y fase de Incubación
- Titular y rutas modificadas
- Resumen y motivo del cambio
- Dependencia creativa o coordinación con otro titular
- Comandos ejecutados, resultado y evidencia manual
- Evidencia de cobertura, capturas o registros pertinentes

## Checklist antes de solicitar revisión

- [ ] Trazabilidad completa declarada. Los seis IDs enlazan a la matriz y aparecen en las pruebas asociadas.
- [ ] CA verificados manualmente y mediante pruebas automatizadas. Adjunté resultados, pasos y evidencia reproducible.
- [ ] Cobertura de `npm run test:coverage` ≥ 90 % por módulo ejecutable de `src/domain/` en líneas, ramas, funciones y sentencias.
- [ ] `npm run lint` y `npm run build` limpios, sin errores ni advertencias.
- [ ] Coordiné los cambios de dominio con sus responsables cuando fue necesario. `src/domain/` se mantiene libre de importaciones de `phaser`.
- [ ] Protocolo de adaptación aplicado cuando corresponde. Verifiqué hitboxes, offsets, `origin`, tiempos de animación, BPM, crossfades y formatos de entrega.
- [ ] `es.json` y `en.json` mantienen paridad. Revisé desbordamientos en la interfaz y las opciones de accesibilidad afectadas.
- [ ] Código limpio. Revisé `console.log()` residuales, código comentado y fechas calendario.
- [ ] Escaleras del Nivel 2 verificadas en el mapa completo cuando el cambio afecta rutas, hitboxes o marcadores.

Si un punto condicional queda fuera del alcance, explica el motivo en la evidencia. Se requiere una aprobación de un Code Owner distinto de quien abre el PR, conversaciones resueltas y los checks Validación Docker y Origen de promoción en verde.

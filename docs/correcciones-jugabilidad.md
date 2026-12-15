# Correcciones de medicinas, tutorial y audio de peatones

Rama de Jairo: `codex/correcciones-tutorial-medicinas-audio`, desde `develop`.

| Hallazgo                                      | Comportamiento esperado                                                                                                                                                                                                                               | Trazabilidad existente                                                             |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| El cuarto calmante no explica el rechazo      | Con tres unidades guardadas, avisar del lÃ­mite durante tres segundos, conservar el objeto y permitir recogerlo tras consumir una. Mensajes ES/EN y anuncio accesible.                                                                                | EP-02 â†’ FT-02.2 â†’ REQ-02.2.1 â†’ CA-02.2.1.2 â†’ TSK-02.2.1.2 â†’ TST-02.2.1.2 |
| Se puede dejar atrÃ¡s al peatÃ³n del tutorial | Limitar el avance a 160 unidades despuÃ©s del marcador mientras falta el encuentro. Permitir retroceder y cambiar de carril. Mostrar una indicaciÃ³n al intentar sobrepasarlo y liberar el lÃ­mite al iniciar el encuentro.                           | EP-02 â†’ FT-02.1 â†’ REQ-02.1.1 â†’ CA-02.1.1.1 â†’ TSK-02.1.1.1 â†’ TST-02.1.1.1 |
| Los NPCs caminan sin pasos                    | Emitir pasos solo para peatones vivos en movimiento a menos de 600 unidades horizontales. Cadencia agregada mÃ¡xima de dos por segundo, volumen menor y canal de limitaciÃ³n independiente del protagonista. Mantener colisiones y golpes existentes. | EP-05 â†’ FT-05.2 â†’ REQ-05.2.1 â†’ CA-05.2.1.2 â†’ TSK-05.2.1.2 â†’ TST-05.2.1.2 |

La capacidad de inventario sigue siendo tres; no hay un lÃ­mite acumulado de recogidas por partida. El peatÃ³n inmÃ³vil del tutorial no debe emitir pasos artificialmente. Se reutilizan los clips existentes, incluyendo pasos sobre madera en interiores; las voces y los recursos definitivos pendientes siguen a cargo de Leonardo y el equipo creativo.

Pruebas de regresiÃ³n: `tests/unit/player-feedback.test.ts` y ampliaciÃ³n de `tests/unit/audio-narrative.test.ts`. Verificar ademÃ¡s en navegador el aviso, la vuelta hacia el peatÃ³n desde ambos carriles laterales y los pasos de multitudes con audio habilitado. Las pruebas automatizadas no sustituyen la escucha y aceptaciÃ³n del equipo.

RevisiÃ³n requerida por los dominios afectados: Britt (estado/tutorial), MarÃ­a (HUD y localizaciÃ³n) y Leonardo (mezclador). Conservar las dos aprobaciones y los checks obligatorios antes de integrar en `develop`.

## Resultado técnico

- Lint y compilaciones web/backend: correctos.
- Suite completa: 67/67 pruebas. Cobertura de dominio: 99,27 % líneas, 97,26 % ramas, 100 % funciones y 99,04 % sentencias; umbrales por archivo aprobados.
- Docker de producción reconstruido con esta rama.
- Chromium con escenarios controlados sobre la compilación de producción: límite de tutorial en x=1580 (marcador x=1420), aviso de inventario lleno y recogida posterior a consumir un calmante. Sin errores de página.
- Audio Web Audio real: música y voz detenidas y señal de base silenciosa antes de emitir un paso de NPC; se detectó señal PCM distinta de cero. Esto verifica reproducción, no aceptación humana de la mezcla.
- Evidencia local no versionada: `coverage/review-feedback/` contiene capturas, resultados y el recorrido de comprobación. El recorrido usa estado controlado y no representa una partida humana completa.

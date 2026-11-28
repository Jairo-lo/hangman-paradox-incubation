# Reglas de negocio y gobernanza

## Juego

- El personaje se mueve en tres carriles de 120 px. Alcance, dirección, carril, energía y límites del mapa determinan el movimiento y el combate.
- El ataque se habilita durante una fractura. El inventario y la durabilidad se actualizan mediante las reglas de dominio.
- La primera colisión tutorial fuerza una fractura. La recuperación deja inestabilidad en 35 y activa el enfriamiento.
- Las multitudes conservan una ruta transitable. La persecución distingue captura y reloj agotado. Cada escondite respeta disponibilidad y duración.
- El shooter mantiene estadísticas separadas de la campaña. Survivor usa oleadas, penalizaciones y recompensas de marcador y conserva la clasificación con PostgreSQL.
- La interfaz ofrece ES/EN y ajustes de destellos y sacudidas. Los medios definitivos se calibran contra sus hitboxes, anclajes, fotogramas de impacto y BPM.

## Integrantes y dominios

| Integrante                   | Cuenta o identificador GitHub                     | Dominio                                                                 | Ramas desde develop                                                                   |
| ---------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Jairo                        | `@Jairo-lo`                                       | Arquitectura, infraestructura, eventos, integración, campaña y Survivor | `feat/jairo-ft01.1-integracion-gobernanza`, `feat/jairo-ft01.2-campana-survivor`      |
| Janine                       | `janine.sanchez@epn.edu.ec` · login por verificar | Físicas, colisiones, combate, inventario y shooter                      | `feat/janine-ft02.1-lane-physics`, `feat/janine-ft02.2-combate-shooter`               |
| María                        | `@Maria-Alq`                                      | Inestabilidad, HUD, menús, accesibilidad y localización                 | `feat/maria-ft03.1-inestabilidad`, `feat/maria-ft03.2-hud-accesibilidad-localizacion` |
| Britt                        | `@Britney1306`                                    | Generación, Policía/Sombra, escondites y escaleras                      | `feat/britt-ft04.1-multitudes`, `feat/britt-ft04.2-persecucion-escondites`            |
| Leonardo                     | `@scorguss`                                       | Tiled, atlas finales, PostFX, WebAudio y burbujas                       | `feat/leonardo-ft05.1-realidad-activos`, `feat/leonardo-ft05.2-audio-narrativa`       |
| Mely                         | Arte y animación                                  | Atlas, sprites, escenarios e iconos                                     | —                                                                                     |
| Angel y Amaru                | Música y audio                                    | BGM, SFX y voz del cuy                                                  | —                                                                                     |
| Daniel, Paula, David y Marco | Guion y diseño                                    | Textos y subtítulos ES/EN, secuencias y mapas                           | —                                                                                     |

## Reglas de ingeniería

- Cada trabajo enlaza EP → FT → REQ → CA → TSK → TST en la [matriz maestra](../specs/README.md#matriz-maestra). Cada CA se formula con Dado, Cuando y Entonces y adjunta la evidencia correspondiente.
- Cada ruta tiene un solo titular. El PR requiere aprobación de ese titular al tocar su dominio. [Matriz de propiedad](../specs/README.md#propiedad-exclusiva)
- Jairo mantiene `src/domain/events/TypedEventBus.ts`. Los sistemas integran sus cambios mediante eventos tipados. El dominio carece de dependencias de Phaser.
- Las ramas de trabajo salen de `develop` según `feat/<desarrollador>-ft<id>-<slug>`. `main` recibe promociones desde `develop`. Se exigen dos aprobaciones, Code Owners, conversaciones resueltas y CI verde en ambas ramas.
- La [checklist de PR](../.github/PULL_REQUEST_TEMPLATE.md) exige cobertura ≥ 90 % por módulo de dominio, lint y compilación limpios, verificación bilingüe y protocolo de integración de medios.
- La planificación usa [FASE-0 a FASE-4](../planning/roadmap.md). Los archivos y mensajes de commit usan estas fases como referencia temporal.

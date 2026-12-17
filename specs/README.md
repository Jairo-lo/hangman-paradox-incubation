# Especificación y trazabilidad de Hangman Paradox

La línea base funcional se conserva. Los activos incorporados son provisionales. Cada responsable audita y refina su dominio desde `develop`. Las ramas de trabajo de esta matriz son asignaciones para el equipo. Cada PR enlaza sus seis identificadores, adjunta la verificación de los CA correspondientes y requiere una aprobación de otro Code Owner y CI verde.

Las correcciones finales, nuevas asignaciones y trazabilidad EP → FT → REQ → CA → TSK → TST se detallan en la [matriz de correcciones de cierre](../docs/correcciones-cierre.md#matriz-de-trazabilidad). Sus tareas están pendientes y sustituyen las instrucciones de tutorial o HUD que entren en conflicto.

## Matriz maestra

Cada fila enlaza el caso y sus evidencias. `REQ`, `CA`, `TSK` y `TST` comparten numeración. Los detalles enlazan de vuelta al requisito y a la matriz. Los casos previstos se distinguen de los casos ya cubiertos.

| Épica           | Feature            | Requisito               | Criterio                 | Tarea                      | Prueba                     | Rama                                               | Archivos objetivo                                                                                                | Titular  | Dependencia creativa o de integración | Fase                                    | Evidencia                    |
| --------------- | ------------------ | ----------------------- | ------------------------ | -------------------------- | -------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------- | --------------------------------------- | ---------------------------- |
| [EP-01](#ep-01) | [FT-01.1](#ft-011) | [REQ-01.1.1](#req-0111) | [CA-01.1.1.1](#ca-01111) | [TSK-01.1.1.1](#tsk-01111) | [TST-01.1.1.1](#tst-01111) | `feat/jairo-ft01.1-integracion-gobernanza`         | `package-lock.json`, `docker/Dockerfile.dev`, `docker-compose.yml`                                               | Jairo    | —                                     | [FASE-0](../planning/roadmap.md#fase-0) | CI existente                 |
| [EP-01](#ep-01) | [FT-01.1](#ft-011) | [REQ-01.1.1](#req-0111) | [CA-01.1.1.2](#ca-01112) | [TSK-01.1.1.2](#tsk-01112) | [TST-01.1.1.2](#tst-01112) | `feat/jairo-ft01.1-integracion-gobernanza`         | `vitest.config.ts`, `package.json`                                                                               | Jairo    | —                                     | [FASE-0](../planning/roadmap.md#fase-0) | CI existente                 |
| [EP-01](#ep-01) | [FT-01.1](#ft-011) | [REQ-01.1.2](#req-0112) | [CA-01.1.2.1](#ca-01121) | [TSK-01.1.2.1](#tsk-01121) | [TST-01.1.2.1](#tst-01121) | `feat/jairo-ft01.1-integracion-gobernanza`         | `src/domain/events/TypedEventBus.ts`                                                                             | Jairo    | —                                     | [FASE-0](../planning/roadmap.md#fase-0) | Base unitaria                |
| [EP-01](#ep-01) | [FT-01.1](#ft-011) | [REQ-01.1.2](#req-0112) | [CA-01.1.2.2](#ca-01122) | [TSK-01.1.2.2](#tsk-01122) | [TST-01.1.2.2](#tst-01122) | `feat/jairo-ft01.1-integracion-gobernanza`         | `.github/CODEOWNERS`, `.github/workflows/ci.yml`, `.github/PULL_REQUEST_TEMPLATE.md`                             | Jairo    | —                                     | [FASE-0](../planning/roadmap.md#fase-0) | Sujeto a verificación remota |
| [EP-01](#ep-01) | [FT-01.2](#ft-012) | [REQ-01.2.1](#req-0121) | [CA-01.2.1.1](#ca-01211) | [TSK-01.2.1.1](#tsk-01211) | [TST-01.2.1.1](#tst-01211) | `feat/jairo-ft01.2-campana-survivor`               | `src/domain/progression/LevelFlow.ts`                                                                            | Jairo    | —                                     | [FASE-2](../planning/roadmap.md#fase-2) | Regresiones verificadas      |
| [EP-01](#ep-01) | [FT-01.2](#ft-012) | [REQ-01.2.1](#req-0121) | [CA-01.2.1.2](#ca-01212) | [TSK-01.2.1.2](#tsk-01212) | [TST-01.2.1.2](#tst-01212) | `feat/jairo-ft01.2-campana-survivor`               | `src/domain/progression/LevelFlow.ts`, `src/phaser/scenes/PlayScene.ts`                                          | Jairo    | —                                     | [FASE-2](../planning/roadmap.md#fase-2) | Restauración verificada      |
| [EP-01](#ep-01) | [FT-01.2](#ft-012) | [REQ-01.2.2](#req-0122) | [CA-01.2.2.1](#ca-01221) | [TSK-01.2.2.1](#tsk-01221) | [TST-01.2.2.1](#tst-01221) | `feat/jairo-ft01.2-campana-survivor`               | `src/domain/progression/SurvivorModeManager.ts`, `src/domain/progression/ScoreCalculator.ts`                     | Jairo    | —                                     | [FASE-3](../planning/roadmap.md#fase-3) | Regresiones verificadas      |
| [EP-01](#ep-01) | [FT-01.3](#ft-013) | [REQ-01.3.1](#req-0131) | [CA-01.3.1.1](#ca-01311) | [TSK-01.3.1.1](#tsk-01311) | [TST-01.3.1.1](#tst-01311) | `codex/jairo-cierre-jugable`                       | `src/phaser/GameApp.ts`, `src/phaser/systems/CinematicAssets.ts`, `src/media/cinematics/`                        | Jairo    | —                                     | [FASE-4](../planning/roadmap.md#fase-4) | Pruebas unitarias y smoke    |
| [EP-01](#ep-01) | [FT-01.4](#ft-014) | [REQ-01.4.1](#req-0141) | [CA-01.4.1.1](#ca-01411) | [TSK-01.4.1.1](#tsk-01411) | [TST-01.4.1.1](#tst-01411) | `codex/jairo-cierre-jugable`                       | `vercel.mjs`, `backend/src/index.ts`, `tools/smoke-browser.py`                                                   | Jairo    | Configuración del servicio API        | [FASE-4](../planning/roadmap.md#fase-4) | Build y smoke configurados   |
| [EP-02](#ep-02) | [FT-02.1](#ft-021) | [REQ-02.1.1](#req-0211) | [CA-02.1.1.1](#ca-02111) | [TSK-02.1.1.1](#tsk-02111) | [TST-02.1.1.1](#tst-02111) | `feat/janine-ft02.1-lane-physics`                  | `src/domain/state/LaneMovementLogic.ts`                                                                          | Janine   | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Base unitaria                |
| [EP-02](#ep-02) | [FT-02.1](#ft-021) | [REQ-02.1.1](#req-0211) | [CA-02.1.1.2](#ca-02112) | [TSK-02.1.1.2](#tsk-02112) | [TST-02.1.1.2](#tst-02112) | `feat/janine-ft02.1-lane-physics`                  | `src/domain/state/LaneMovementLogic.ts`                                                                          | Janine   | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Prueba automatizada          |
| [EP-02](#ep-02) | [FT-02.1](#ft-021) | [REQ-02.1.2](#req-0212) | [CA-02.1.2.1](#ca-02121) | [TSK-02.1.2.1](#tsk-02121) | [TST-02.1.2.1](#tst-02121) | `feat/janine-ft02.1-lane-physics`                  | `src/phaser/entities/PlayerSprite.ts`, `src/phaser/config/LaneConstants.ts`                                      | Janine   | Mely y Leonardo                       | [FASE-1](../planning/roadmap.md#fase-1) | Prueba automatizada          |
| [EP-02](#ep-02) | [FT-02.1](#ft-021) | [REQ-02.1.2](#req-0212) | [CA-02.1.2.2](#ca-02122) | [TSK-02.1.2.2](#tsk-02122) | [TST-02.1.2.2](#tst-02122) | `feat/janine-ft02.1-lane-physics`                  | `src/phaser/entities/PlayerSprite.ts`                                                                            | Janine   | Mely y Leonardo                       | [FASE-1](../planning/roadmap.md#fase-1) | Prueba automatizada          |
| [EP-02](#ep-02) | [FT-02.2](#ft-022) | [REQ-02.2.1](#req-0221) | [CA-02.2.1.1](#ca-02211) | [TSK-02.2.1.1](#tsk-02211) | [TST-02.2.1.1](#tst-02211) | `feat/janine-ft02.2-combate-shooter`               | `src/domain/combat/CombatCalculator.ts`                                                                          | Janine   | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Base unitaria                |
| [EP-02](#ep-02) | [FT-02.2](#ft-022) | [REQ-02.2.1](#req-0221) | [CA-02.2.1.2](#ca-02212) | [TSK-02.2.1.2](#tsk-02212) | [TST-02.2.1.2](#tst-02212) | `feat/janine-ft02.2-combate-shooter`               | `src/domain/combat/InventorySystem.ts`                                                                           | Janine   | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Base unitaria                |
| [EP-02](#ep-02) | [FT-02.2](#ft-022) | [REQ-02.2.2](#req-0222) | [CA-02.2.2.1](#ca-02221) | [TSK-02.2.2.1](#tsk-02221) | [TST-02.2.2.1](#tst-02221) | `feat/janine-ft02.2-combate-shooter`               | `src/domain/combat/ShooterWaveLogic.ts`                                                                          | Janine   | —                                     | [FASE-2](../planning/roadmap.md#fase-2) | Base unitaria                |
| [EP-02](#ep-02) | [FT-02.2](#ft-022) | [REQ-02.2.2](#req-0222) | [CA-02.2.2.2](#ca-02222) | [TSK-02.2.2.2](#tsk-02222) | [TST-02.2.2.2](#tst-02222) | `feat/janine-ft02.2-combate-shooter`               | `public/assets/sprites/reticle.png`, `public/assets/sprites/pistol.png`, `src/domain/combat/ShooterWaveLogic.ts` | Janine   | Mely y Leonardo                       | [FASE-2](../planning/roadmap.md#fase-2) | Prueba automatizada          |
| [EP-03](#ep-03) | [FT-03.1](#ft-031) | [REQ-03.1.1](#req-0311) | [CA-03.1.1.1](#ca-03111) | [TSK-03.1.1.1](#tsk-03111) | [TST-03.1.1.1](#tst-03111) | `feat/maria-ft03.1-inestabilidad`                  | `src/domain/state/InstabilityManager.ts`                                                                         | María    | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Base unitaria                |
| [EP-03](#ep-03) | [FT-03.1](#ft-031) | [REQ-03.1.1](#req-0311) | [CA-03.1.1.2](#ca-03112) | [TSK-03.1.1.2](#tsk-03112) | [TST-03.1.1.2](#tst-03112) | `feat/maria-ft03.1-inestabilidad`                  | `src/domain/state/InstabilityManager.ts`                                                                         | María    | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Base unitaria                |
| [EP-03](#ep-03) | [FT-03.1](#ft-031) | [REQ-03.1.2](#req-0312) | [CA-03.1.2.1](#ca-03121) | [TSK-03.1.2.1](#tsk-03121) | [TST-03.1.2.1](#tst-03121) | `feat/maria-ft03.1-inestabilidad`                  | `src/phaser/systems/AccessibilityController.ts`                                                                  | María    | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Pendiente de ejecución       |
| [EP-03](#ep-03) | [FT-03.1](#ft-031) | [REQ-03.1.2](#req-0312) | [CA-03.1.2.2](#ca-03122) | [TSK-03.1.2.2](#tsk-03122) | [TST-03.1.2.2](#tst-03122) | `feat/maria-ft03.1-inestabilidad`                  | `src/phaser/GameApp.ts`, `src/phaser/scenes/MainMenuScene.ts`                                                    | María    | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Pendiente de ejecución       |
| [EP-03](#ep-03) | [FT-03.2](#ft-032) | [REQ-03.2.1](#req-0321) | [CA-03.2.1.1](#ca-03211) | [TSK-03.2.1.1](#tsk-03211) | [TST-03.2.1.1](#tst-03211) | `feat/maria-ft03.2-hud-accesibilidad-localizacion` | `src/phaser/scenes/UIScene.ts`                                                                                   | María    | Mely; revisión con Guion              | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-03](#ep-03) | [FT-03.2](#ft-032) | [REQ-03.2.1](#req-0321) | [CA-03.2.1.2](#ca-03212) | [TSK-03.2.1.2](#tsk-03212) | [TST-03.2.1.2](#tst-03212) | `feat/maria-ft03.2-hud-accesibilidad-localizacion` | `src/style.css`, `src/phaser/scenes/UIScene.ts`, `src/phaser/GameApp.ts`                                         | María    | Mely; revisión con Guion              | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-03](#ep-03) | [FT-03.2](#ft-032) | [REQ-03.2.2](#req-0322) | [CA-03.2.2.1](#ca-03221) | [TSK-03.2.2.1](#tsk-03221) | [TST-03.2.2.1](#tst-03221) | `feat/maria-ft03.2-hud-accesibilidad-localizacion` | `public/assets/locales/es.json`, `public/assets/locales/en.json`, `src/phaser/systems/i18n.ts`                   | María    | Daniel, Paula, David y Marco          | [FASE-3](../planning/roadmap.md#fase-3) | Base unitaria                |
| [EP-03](#ep-03) | [FT-03.2](#ft-032) | [REQ-03.2.2](#req-0322) | [CA-03.2.2.2](#ca-03222) | [TSK-03.2.2.2](#tsk-03222) | [TST-03.2.2.2](#tst-03222) | `feat/maria-ft03.2-hud-accesibilidad-localizacion` | `src/phaser/GameApp.ts`, `src/phaser/systems/i18n.ts`, `public/assets/locales/`                                  | María    | Daniel, Paula, David y Marco          | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-04](#ep-04) | [FT-04.1](#ft-041) | [REQ-04.1.1](#req-0411) | [CA-04.1.1.1](#ca-04111) | [TSK-04.1.1.1](#tsk-04111) | [TST-04.1.1.1](#tst-04111) | `feat/britt-ft04.1-multitudes`                     | `src/domain/ai/CrowdGenerator.ts`                                                                                | Britt    | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Base unitaria                |
| [EP-04](#ep-04) | [FT-04.1](#ft-041) | [REQ-04.1.1](#req-0411) | [CA-04.1.1.2](#ca-04112) | [TSK-04.1.1.2](#tsk-04112) | [TST-04.1.1.2](#tst-04112) | `feat/britt-ft04.1-multitudes`                     | `src/domain/ai/CrowdGenerator.ts`                                                                                | Britt    | —                                     | [FASE-1](../planning/roadmap.md#fase-1) | Pendiente de ejecución       |
| [EP-04](#ep-04) | [FT-04.1](#ft-041) | [REQ-04.1.2](#req-0412) | [CA-04.1.2.1](#ca-04121) | [TSK-04.1.2.1](#tsk-04121) | [TST-04.1.2.1](#tst-04121) | `feat/britt-ft04.1-multitudes`                     | `src/domain/state/GameState.ts`                                                                                  | Britt    | —                                     | [FASE-2](../planning/roadmap.md#fase-2) | Base unitaria                |
| [EP-04](#ep-04) | [FT-04.1](#ft-041) | [REQ-04.1.2](#req-0412) | [CA-04.1.2.2](#ca-04122) | [TSK-04.1.2.2](#tsk-04122) | [TST-04.1.2.2](#tst-04122) | `feat/britt-ft04.1-multitudes`                     | `src/domain/state/GameState.ts`, `src/phaser/entities/PedestrianEntity.ts`                                       | Britt    | Mapas Tiled de Leonardo               | [FASE-2](../planning/roadmap.md#fase-2) | Pendiente de ejecución       |
| [EP-04](#ep-04) | [FT-04.1](#ft-041) | [REQ-04.1.3](#req-0413) | [CA-04.1.3.1](#ca-04131) | [TSK-04.1.3.1](#tsk-04131) | [TST-04.1.3.1](#tst-04131) | `feat/jairo-multitudes-carriles`                   | `src/domain/ai/CrowdGenerator.ts`                                                                                | Jairo    | Revisión de Britt                     | [FASE-4](../planning/roadmap.md#fase-4) | Verificado en Vitest         |
| [EP-04](#ep-04) | [FT-04.1](#ft-041) | [REQ-04.1.3](#req-0413) | [CA-04.1.3.2](#ca-04132) | [TSK-04.1.3.2](#tsk-04132) | [TST-04.1.3.2](#tst-04132) | `feat/jairo-multitudes-carriles`                   | `src/domain/state/GameState.ts`                                                                                  | Jairo    | Revisión de Britt                     | [FASE-4](../planning/roadmap.md#fase-4) | Verificado en Vitest         |
| [EP-04](#ep-04) | [FT-04.1](#ft-041) | [REQ-04.1.3](#req-0413) | [CA-04.1.3.3](#ca-04133) | [TSK-04.1.3.3](#tsk-04133) | [TST-04.1.3.3](#tst-04133) | `feat/jairo-multitudes-carriles`                   | `src/domain/config/balance.json`                                                                                 | Jairo    | —                                     | [FASE-4](../planning/roadmap.md#fase-4) | Verificado en Vitest         |
| [EP-04](#ep-04) | [FT-04.1](#ft-041) | [REQ-04.1.3](#req-0413) | [CA-04.1.3.4](#ca-04134) | [TSK-04.1.3.4](#tsk-04134) | [TST-04.1.3.4](#tst-04134) | `feat/jairo-multitudes-carriles`                   | `src/phaser/scenes/PlayScene.ts`                                                                                 | Jairo    | —                                     | [FASE-4](../planning/roadmap.md#fase-4) | Verificado en Chromium       |
| [EP-04](#ep-04) | [FT-04.2](#ft-042) | [REQ-04.2.1](#req-0421) | [CA-04.2.1.1](#ca-04211) | [TSK-04.2.1.1](#tsk-04211) | [TST-04.2.1.1](#tst-04211) | `feat/britt-ft04.2-persecucion-escondites`         | `src/domain/state/GameState.ts`, `src/domain/ai/PursuerLogic.ts`                                                 | Britt    | —                                     | [FASE-2](../planning/roadmap.md#fase-2) | Base unitaria                |
| [EP-04](#ep-04) | [FT-04.2](#ft-042) | [REQ-04.2.1](#req-0421) | [CA-04.2.1.2](#ca-04212) | [TSK-04.2.1.2](#tsk-04212) | [TST-04.2.1.2](#tst-04212) | `feat/britt-ft04.2-persecucion-escondites`         | `src/domain/ai/PursuerLogic.ts`, `src/phaser/entities/PursuerEntity.ts`                                          | Britt    | —                                     | [FASE-2](../planning/roadmap.md#fase-2) | Base unitaria                |
| [EP-04](#ep-04) | [FT-04.2](#ft-042) | [REQ-04.2.2](#req-0422) | [CA-04.2.2.1](#ca-04221) | [TSK-04.2.2.1](#tsk-04221) | [TST-04.2.2.1](#tst-04221) | `feat/britt-ft04.2-persecucion-escondites`         | `src/domain/ai/HideoutDoorLogic.ts`                                                                              | Britt    | —                                     | [FASE-2](../planning/roadmap.md#fase-2) | Base unitaria                |
| [EP-04](#ep-04) | [FT-04.2](#ft-042) | [REQ-04.2.2](#req-0422) | [CA-04.2.2.2](#ca-04222) | [TSK-04.2.2.2](#tsk-04222) | [TST-04.2.2.2](#tst-04222) | `feat/britt-ft04.2-persecucion-escondites`         | `src/domain/state/GameState.ts`, `src/phaser/entities/InteractableItem.ts`                                       | Britt    | Mapas Tiled de Leonardo y Guion       | [FASE-2](../planning/roadmap.md#fase-2) | Pendiente de ejecución       |
| [EP-05](#ep-05) | [FT-05.1](#ft-051) | [REQ-05.1.1](#req-0511) | [CA-05.1.1.1](#ca-05111) | [TSK-05.1.1.1](#tsk-05111) | [TST-05.1.1.1](#tst-05111) | `feat/leonardo-ft05.1-realidad-activos`            | `public/assets/sprites/characters.json`, `public/assets/tilemaps/`                                               | Leonardo | Mely; mapas con Guion                 | [FASE-3](../planning/roadmap.md#fase-3) | Base unitaria                |
| [EP-05](#ep-05) | [FT-05.1](#ft-051) | [REQ-05.1.1](#req-0511) | [CA-05.1.1.2](#ca-05112) | [TSK-05.1.1.2](#tsk-05112) | [TST-05.1.1.2](#tst-05112) | `feat/leonardo-ft05.1-realidad-activos`            | `public/assets/sprites/characters.png`, `public/assets/sprites/characters.json`, `public/assets/tilemaps/`       | Leonardo | Mely; mapas con Guion                 | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-05](#ep-05) | [FT-05.1](#ft-051) | [REQ-05.1.2](#req-0512) | [CA-05.1.2.1](#ca-05121) | [TSK-05.1.2.1](#tsk-05121) | [TST-05.1.2.1](#tst-05121) | `feat/leonardo-ft05.1-realidad-activos`            | `src/phaser/systems/PostFXPipeline.ts`                                                                           | Leonardo | Mely; mapas con Guion                 | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-05](#ep-05) | [FT-05.1](#ft-051) | [REQ-05.1.2](#req-0512) | [CA-05.1.2.2](#ca-05122) | [TSK-05.1.2.2](#tsk-05122) | [TST-05.1.2.2](#tst-05122) | `feat/leonardo-ft05.1-realidad-activos`            | `src/phaser/systems/PostFXPipeline.ts`                                                                           | Leonardo | Mely; mapas con Guion                 | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-05](#ep-05) | [FT-05.2](#ft-052) | [REQ-05.2.1](#req-0521) | [CA-05.2.1.1](#ca-05211) | [TSK-05.2.1.1](#tsk-05211) | [TST-05.2.1.1](#tst-05211) | `feat/leonardo-ft05.2-audio-narrativa`             | `src/phaser/systems/AudioMixerController.ts`, `public/assets/audio/bgm/`                                         | Leonardo | Angel y Amaru                         | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-05](#ep-05) | [FT-05.2](#ft-052) | [REQ-05.2.1](#req-0521) | [CA-05.2.1.2](#ca-05212) | [TSK-05.2.1.2](#tsk-05212) | [TST-05.2.1.2](#tst-05212) | `feat/leonardo-ft05.2-audio-narrativa`             | `src/phaser/systems/AudioMixerController.ts`, `public/assets/audio/sfx/`, `public/assets/audio/voice/`           | Leonardo | Angel y Amaru                         | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-05](#ep-05) | [FT-05.3](#ft-053) | [REQ-05.3.1](#req-0531) | [CA-05.3.1.1](#ca-05311) | [TSK-05.3.1.1](#tsk-05311) | [TST-05.3.1.1](#tst-05311) | `codex/jairo-cierre-jugable`                       | `src/phaser/GameApp.ts`, `public/assets/audio/voice/`                                                            | Jairo    | Voz provista por equipo creativo      | [FASE-4](../planning/roadmap.md#fase-4) | Pruebas unitarias y partida  |
| [EP-05](#ep-05) | [FT-05.4](#ft-054) | [REQ-05.4.1](#req-0541) | [CA-05.4.1.1](#ca-05411) | [TSK-05.4.1.1](#tsk-05411) | [TST-05.4.1.1](#tst-05411) | `codex/jairo-cierre-jugable`                       | `src/phaser/scenes/PlayScene.ts`, `src/phaser/scenes/UIScene.ts`, `src/style.css`                                | Jairo    | Capas transparentes de arte           | [FASE-4](../planning/roadmap.md#fase-4) | Pruebas unitarias y partida  |
| [EP-05](#ep-05) | [FT-05.2](#ft-052) | [REQ-05.2.2](#req-0522) | [CA-05.2.2.1](#ca-05221) | [TSK-05.2.2.1](#tsk-05221) | [TST-05.2.2.1](#tst-05221) | `feat/leonardo-ft05.2-audio-narrativa`             | `src/phaser/systems/DialogueBubbleRenderer.ts`                                                                   | Leonardo | Guion, Angel y Amaru                  | [FASE-3](../planning/roadmap.md#fase-3) | Pendiente de ejecución       |
| [EP-05](#ep-05) | [FT-05.2](#ft-052) | [REQ-05.2.2](#req-0522) | [CA-05.2.2.2](#ca-05222) | [TSK-05.2.2.2](#tsk-05222) | [TST-05.2.2.2](#tst-05222) | `feat/leonardo-ft05.2-audio-narrativa`             | `src/phaser/systems/DialogueBubbleRenderer.ts`, `public/assets/audio/voice/`                                     | Leonardo | Guion, Angel y Amaru                  | [FASE-4](../planning/roadmap.md#fase-4) | Pendiente de ejecución       |

## Responsables por dominio

Los cinco integrantes son Code Owners de todas las rutas. La asignación por dominio indica quién mantiene cada sistema y con quién coordinar cambios de balance, niveles Tiled o puntos de integración. Jairo mantiene la infraestructura, la integración y `src/domain/events/TypedEventBus.ts`. Los sistemas se coordinan mediante eventos tipados.

La tabla identifica responsables técnicos por dominio. Las cuentas necesitan acceso de escritura para que GitHub las resuelva como Code Owners.

| Titular  | GitHub          | Rutas asignadas                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Jairo    | @Jairo-lo       | `/.github/`, `/docker/`, `/docker-compose.yml`, `/backend/`, `/src/domain/events/`, `/src/domain/config/`, `/src/domain/progression/`, `/src/domain/state/World.ts`, `/src/phaser/config/PhaserGameConfig.ts`, `/src/phaser/scenes/BootScene.ts`, `/src/phaser/scenes/PlayScene.ts`, `/src/services/`, `/src/main.ts`, `/package.json`, `/package-lock.json`, `/vitest.config.ts`, `/vite.config.ts`, `/tsconfig.json`                                                   |
| Janine   | @Janine-Sanchez | `/src/domain/combat/`, `/src/domain/state/LaneMovementLogic.ts`, `/src/phaser/entities/PlayerSprite.ts`, `/src/phaser/config/LaneConstants.ts`, `/public/assets/sprites/reticle.png`, `/public/assets/sprites/pistol.png`, `/public/assets/sprites/axe.png`, `/public/assets/sprites/bottle.png`, `/public/assets/sprites/branch.png`, `/public/assets/sprites/stone.png`                                                                                                |
| María    | @Maria-Alq      | `/src/domain/state/InstabilityManager.ts`, `/src/domain/state/RealityState.ts`, `/src/phaser/systems/AccessibilityController.ts`, `/src/phaser/systems/i18n.ts`, `/src/phaser/GameApp.ts`, `/src/phaser/scenes/MainMenuScene.ts`, `/src/phaser/scenes/UIScene.ts`, `/public/assets/locales/`, `/public/assets/sprites/health.png`, `/public/assets/sprites/instability.png`, `/public/assets/sprites/stamina.png`, `/public/assets/sprites/calmer.png`, `/src/style.css` |
| Britt    | @Britney1306    | `/src/domain/ai/`, `/src/domain/state/GameState.ts`, `/src/phaser/entities/InteractableItem.ts`, `/src/phaser/entities/PursuerEntity.ts`, `/src/phaser/entities/PedestrianEntity.ts`                                                                                                                                                                                                                                                                                     |
| Leonardo | @scorguss       | `/src/phaser/systems/PostFXPipeline.ts`, `/src/phaser/systems/DialogueBubbleRenderer.ts`, `/src/phaser/systems/AudioMixerController.ts`, `/public/assets/tilemaps/`, `/public/assets/audio/`, `/public/assets/sprites/characters.*`, `/public/assets/sprites/cover.png`, `/public/assets/sprites/cuy.png`, `/public/assets/sprites/street-*.png`, `/public/assets/sprites/building-*.png`, `/public/assets/sprites/apartment-*.png`                                      |

## Protocolo de adaptación de activos definitivos

1. Inventaría clips, frames, escalas y pivotes con el equipo creativo. Conserva las claves del atlas y los nombres de eventos que consume la vista, o documenta y coordina cualquier migración.
2. Mide el arte de referencia a 128×192 px para protagonista y NPC y 144×208 px para Policía/Sombra. Recalibra cuerpos y offsets de colisión para las tres franjas de 120 px. La base usa colisiones discretas por carril. Si el equipo integra cuerpos de Arcade Physics, aplica los tamaños y offsets medidos al body y vuelve a comprobar el contacto en bordes y transiciones de carril.
3. Alinea el `origin` de Normal y Fractura respecto del mismo punto de apoyo. Compara las poses de mutación al mismo `x,y` y exige una diferencia visual máxima de 1 px en el anclaje.
4. Vincula daño y SFX al fotograma autorizado de impacto. Verifica un único daño por acción y prueba cancelaciones, animaciones invertidas y límites de la retícula. Calibra crossfades de WebAudio al BPM y al punto de bucle reales de BGM en OGG y MP3.
5. Britt corrige y prueba el disparador de las escaleras con el mapa completo del Nivel 2. Leonardo coordina las capas de Tiled. María verifica desbordamientos en ES/EN en HUD, menús, ranking y subtítulos, con capturas en las dos resoluciones del criterio.
6. Adjunta evidencia al PR. Cada módulo ejecutable de dominio mantiene al menos 90 % en líneas, ramas, funciones y sentencias. Ejecuta `npm run lint`, `npm run test:coverage` y `npm run build` y registra los CA comprobados manual y automáticamente.

## Entregables creativos

| Pieza              | Especificación                                                                                                                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arte general       | PNG sin pérdida, RGB de 24 bits más alfa, atlas JSON Hash o Array de TexturePacker o Aseprite. Máximo 2048×2048 y dimensiones potencia de dos.                                                                 |
| Protagonista       | Frames 128×192. Ciclos `idle`, `walk_forward`, `walk_backward`, `run`, `switch_lane`, `attack_melee`, `throw_stone`, `hurt`, `death`, a 6–8 FPS como mínimo.                                                   |
| Peatones y vecinos | 128×192. Variantes normales y de fractura con la misma silueta y pivote. Ojos blancos `#FFFFFF` para civiles y rojos `#FF1E1E` para amenazas imaginarias. Policía y sombra de 144×208.                         |
| Parallax           | Cuatro capas de 1920×1080 repetibles en X. Cielo, siluetas lejanas, fachadas y suelo. Los 360 px inferiores se reparten en tres franjas de 120 px. Entregar ambas realidades.                                  |
| Interfaz           | Íconos y retícula 64×64, retrato animado del cuy 256×256.                                                                                                                                                      |
| Música             | OGG Vorbis q6 (~192 kbps, 44.1 kHz, fuente 16 bits) y MP3 192 kbps. Estéreo, bucles 60–120 s, hasta 3 MB por archivo. Las versiones Normal/Fractura comparten tempo, tonalidad y punto de bucle.               |
| Efectos            | Mono salvo ambientes, normalizados a −3 dB, menos de 3 s, hasta 250 KB. Pasos en asfalto y madera, choque, transición, golpes de armas, disparo, vidrio, calmante, puerta, ascensor y latidos de 60 y 140 BPM. |
| Voz                | OGG mono, clips menores que 4 s, voz del cuy aguda, ágil y burlona.                                                                                                                                            |
| Datos              | JSON UTF-8 con paridad de claves y estructura validada. `public/assets/locales/{es,en}.json` para interfaz y diálogos. `src/domain/config/balance.json` para parámetros jugables.                              |

Mely entrega arte, atlas y animaciones. Angel y Amaru entregan BGM, SFX y voces. Daniel, Paula, David y Marco validan textos ES/EN, diálogos, secuencias y datos de niveles. Leonardo coordina la integración de medios y mapas con Janine, María y Britt según las rutas de la matriz.

## EP-01

Infraestructura Docker, gobernanza y progresión. Features de esta épica. [FT-01.1](#ft-011) y [FT-01.2](#ft-012).

### FT-01.1

Infraestructura y gobernanza. Épica [EP-01](#ep-01). Titular Jairo. Rama `feat/jairo-ft01.1-integracion-gobernanza`. Requisitos [REQ-01.1.1](#req-0111) y [REQ-01.1.2](#req-0112).

#### REQ-01.1.1

Compilación y entorno reproducibles. Feature [FT-01.1](#ft-011). Criterios [CA-01.1.1.1](#ca-01111) y [CA-01.1.1.2](#ca-01112). [Volver a la matriz](#matriz-maestra).

##### CA-01.1.1.1

- **Dado** El checkout incluye los archivos de dependencias fijadas.
- **Cuando** se ejecuta el servicio ci-test-runner.
- **Entonces** lint y builds de cliente y backend terminan con código cero.

###### TSK-01.1.1.1

Mantener la instalación reproducible y la compilación. Titular Jairo. Objetivos `package-lock.json`, `docker/Dockerfile.dev`, `docker-compose.yml`. Dependencia —. Fase [FASE-0](../planning/roadmap.md#fase-0). Verifica [CA-01.1.1.1](#ca-01111) para [REQ-01.1.1](#req-0111).

###### TST-01.1.1.1

CI Docker, trabajo Validación Docker. Vincula [REQ-01.1.1](#req-0111), [CA-01.1.1.1](#ca-01111) y [TSK-01.1.1.1](#tsk-01111). Estado de evidencia: CI existente. Configuración en [el flujo de CI](../.github/workflows/ci.yml).

##### CA-01.1.1.2

- **Dado** El dominio y Vitest están instalados.
- **Cuando** se ejecuta npm run test:coverage.
- **Entonces** líneas, ramas, funciones y sentencias alcanzan 90 % en cada módulo ejecutable.

###### TSK-01.1.1.2

Revisar la configuración y el umbral por módulo. Titular Jairo. Objetivos `vitest.config.ts`, `package.json`. Dependencia —. Fase [FASE-0](../planning/roadmap.md#fase-0). Verifica [CA-01.1.1.2](#ca-01112) para [REQ-01.1.1](#req-0111).

###### TST-01.1.1.2

Vitest y su resumen de cobertura. Vincula [REQ-01.1.1](#req-0111), [CA-01.1.1.2](#ca-01112) y [TSK-01.1.1.2](#tsk-01112). Estado de evidencia: CI existente. Configuración en [el flujo de CI](../.github/workflows/ci.yml).

#### REQ-01.1.2

Gobernanza y bus de integración. Feature [FT-01.1](#ft-011). Criterios [CA-01.1.2.1](#ca-01121) y [CA-01.1.2.2](#ca-01122). [Volver a la matriz](#matriz-maestra).

##### CA-01.1.2.1

- **Dado** Un evento tipado tiene dos suscripciones y una se retira durante la entrega.
- **Cuando** se vuelve a emitir el mismo tipo.
- **Entonces** la suscripción retirada queda fuera de la segunda entrega y la otra sigue activa.

###### TSK-01.1.2.1

Auditar el contrato de emisión y cancelación del bus. Titular Jairo. Objetivos `src/domain/events/TypedEventBus.ts`. Dependencia —. Fase [FASE-0](../planning/roadmap.md#fase-0). Verifica [CA-01.1.2.1](#ca-01121) para [REQ-01.1.2](#req-0112).

###### TST-01.1.2.1

Emisión y baja de un listener. Vincula [REQ-01.1.2](#req-0112), [CA-01.1.2.1](#ca-01121) y [TSK-01.1.2.1](#tsk-01121). Verificado con [baja durante la entrega](../tests/unit/core.test.ts) y [cambios de suscripción durante una emisión](../tests/unit/event-bus.test.ts).

##### CA-01.1.2.2

- **Dado** Un PR apunta a main o develop.
- **Cuando** GitHub evalúa su fusión.
- **Entonces** exige una aprobación de un Code Owner distinto de quien abre el PR, conversaciones resueltas y los checks Validación Docker y Origen de promoción. Los PR a main salen de develop del mismo repositorio.

###### TSK-01.1.2.2

Aplicar y consultar las reglas por rama y sus checks. Titular Jairo. Objetivos `.github/CODEOWNERS`, `.github/workflows/ci.yml`, `.github/PULL_REQUEST_TEMPLATE.md`. Dependencia —. Fase [FASE-0](../planning/roadmap.md#fase-0). Verifica [CA-01.1.2.2](#ca-01122) para [REQ-01.1.2](#req-0112).

###### TST-01.1.2.2

Consulta REST de protecciones y verificación de promoción. Vincula [REQ-01.1.2](#req-0112), [CA-01.1.2.2](#ca-01122) y [TSK-01.1.2.2](#tsk-01122). Se verificaron las protecciones en GitHub y la regla de promoción con origen local, rama incorrecta y bifurcación. La emisión de checks al PR depende de una ejecución de Actions.

### FT-01.2

Campaña y Survivor. Épica [EP-01](#ep-01). Titular Jairo. Rama `feat/jairo-ft01.2-campana-survivor`. Requisitos [REQ-01.2.1](#req-0121) y [REQ-01.2.2](#req-0122).

#### REQ-01.2.1

Campaña y guardado. Feature [FT-01.2](#ft-012). Criterios [CA-01.2.1.1](#ca-01211) y [CA-01.2.1.2](#ca-01212). [Volver a la matriz](#matriz-maestra).

##### CA-01.2.1.1

- **Dado** Se inicia Historia en La Calle.
- **Cuando** el jugador avanza por los niveles y supera el shooter.
- **Entonces** se encadenan las tres escenas, la revelación y el final de Historia; las etapas terminales se mantienen.

###### TSK-01.2.1.1

Auditar las transiciones de LevelFlow. Titular Jairo. Objetivos `src/domain/progression/LevelFlow.ts`. Dependencia —. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-01.2.1.1](#ca-01211) para [REQ-01.2.1](#req-0121).

###### TST-01.2.1.1

Campaña simulada y bloqueo de etapas terminales. Vincula [REQ-01.2.1](#req-0121), [CA-01.2.1.1](#ca-01211) y [TSK-01.2.1.1](#tsk-01211). Verificado en Vitest con [campaña simulada](../tests/unit/campaign.test.ts) y [regresiones de etapas terminales](../tests/unit/progression.test.ts). En Chromium se completó la campaña con [distancias reducidas para la prueba](../tools/smoke-browser.py).

##### CA-01.2.1.2

- **Dado** Existe un punto de control de El Apartamento.
- **Cuando** se restaura la partida y se pierde el shooter.
- **Entonces** se restaura el estado de campaña y la derrota se registra como shooter sin modificar los contadores restaurados.

###### TSK-01.2.1.2

Verificar restauración e integración del flujo de campaña. Titular Jairo. Objetivos `src/domain/progression/LevelFlow.ts`, `src/phaser/scenes/PlayScene.ts`. Dependencia —. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-01.2.1.2](#ca-01212) para [REQ-01.2.1](#req-0121).

###### TST-01.2.1.2

Restauración y derrota aislada. Vincula [REQ-01.2.1](#req-0121), [CA-01.2.1.2](#ca-01212) y [TSK-01.2.1.2](#tsk-01212). Verificado en Vitest con [restauración del apartamento y aislamiento de la derrota del shooter](../tests/unit/campaign.test.ts).

#### REQ-01.2.2

Survivor, clasificación y telemetría. Feature [FT-01.2](#ft-012). Criterios [CA-01.2.2.1](#ca-01221) y [CA-01.2.2.2](#ca-01222). [Volver a la matriz](#matriz-maestra).

##### CA-01.2.2.1

- **Dado** Survivor tiene rachas limpias y oleadas consecutivas.
- **Cuando** avanza el reloj entre límites de oleada.
- **Entonces** el marcador diferencia rachas limpias y penalizaciones y las recompensas se calculan una vez por oleada.

###### TSK-01.2.2.1

Revisar puntuación y progresión de oleadas. Titular Jairo. Objetivos `src/domain/progression/SurvivorModeManager.ts`, `src/domain/progression/ScoreCalculator.ts`. Dependencia —. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-01.2.2.1](#ca-01221) para [REQ-01.2.2](#req-0122).

###### TST-01.2.2.1

Puntuación y oleadas consecutivas. Vincula [REQ-01.2.2](#req-0122), [CA-01.2.2.1](#ca-01221) y [TSK-01.2.2.1](#tsk-01221). Verificado en Vitest con [oleadas, intervalos inválidos y recompensa única](../tests/unit/progression.test.ts).

##### CA-01.2.2.2

- **Dado** La API responde a través de Nginx y PostgreSQL.
- **Cuando** se envía un puntaje válido, se repite su identificador y se consulta la clasificación.
- **Entonces** se confirma el alta y el reintento idempotente; el dato se lista y un payload inválido se rechaza.

###### TSK-01.2.2.2

Validar clasificación y persistencia a través del proxy. Titular Jairo. Objetivos `backend/src/api.ts`, `src/services/TelemetryClient.ts`. Dependencia —. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-01.2.2.2](#ca-01222) para [REQ-01.2.2](#req-0122).

###### TST-01.2.2.2

Smoke Nginx y PostgreSQL; ejecutar tools/smoke-api.py. Vincula [REQ-01.2.2](#req-0122), [CA-01.2.2.2](#ca-01222) y [TSK-01.2.2.2](#tsk-01222). Verificado con Nginx y PostgreSQL. La [prueba de API](../tools/smoke-api.py) comprueba envíos concurrentes, reintento idéntico, conflicto de contenido para el mismo ID y una única entrada persistida.

### FT-01.3

Inicio audiovisual y resultados de campaña. Épica [EP-01](#ep-01). Titular Jairo. Rama `codex/jairo-cierre-jugable`. Requisito [REQ-01.3.1](#req-0131).

#### REQ-01.3.1

La campaña presenta medios de inicio y cierre disponibles con controles de reproducción, omisión y recuperación cuando un vídeo no puede reproducirse. Criterios [CA-01.3.1.1](#ca-01311). [Volver a la matriz](#matriz-maestra).

##### CA-01.3.1.1

- **Dado** El medio de inicio, créditos, derrota o victoria está disponible o falla su carga.
- **Cuando** se muestra la secuencia correspondiente.
- **Entonces** se puede continuar con la acción adecuada y el juego conserva su flujo hacia menú, reintento o cierre.

###### TSK-01.3.1.1

Integrar la selección de cinemáticas y sus rutas de continuación y fallback. Titular Jairo. Objetivos `src/phaser/GameApp.ts`, `src/phaser/systems/CinematicAssets.ts`, `src/media/cinematics/`. Dependencia —. Fase [FASE-4](../planning/roadmap.md#fase-4). Verifica [CA-01.3.1.1](#ca-01311) para [REQ-01.3.1](#req-0131).

###### TST-01.3.1.1

Pruebas unitarias de campaña y smoke automatizado de Chromium. Vincula [REQ-01.3.1](#req-0131), [CA-01.3.1.1](#ca-01311) y [TSK-01.3.1.1](#tsk-01311). Aceptación de reproducción, proporción y audio queda pendiente de recorrido humano.

### FT-01.4

Publicación web y servicio de clasificación. Épica [EP-01](#ep-01). Titular Jairo. Rama `codex/jairo-cierre-jugable`. Requisito [REQ-01.4.1](#req-0141).

#### REQ-01.4.1

La aplicación puede construirse para alojamiento web estático y enrutar solicitudes de API al servicio configurado, con validación explícita del origen en producción. Criterios [CA-01.4.1.1](#ca-01411). [Volver a la matriz](#matriz-maestra).

##### CA-01.4.1.1

- **Dado** Se define el origen de API requerido para producción.
- **Cuando** se construye y se usa la aplicación desplegada.
- **Entonces** la compilación aplica la configuración y las solicitudes `/api/*` se enrutan al origen configurado.

###### TSK-01.4.1.1

Configurar la compilación, el proxy de API y el arranque del backend para el entorno publicado. Titular Jairo. Objetivos `vercel.mjs`, `backend/src/index.ts`, `tools/smoke-browser.py`. Dependencia servicio API configurado. Fase [FASE-4](../planning/roadmap.md#fase-4). Verifica [CA-01.4.1.1](#ca-01411) para [REQ-01.4.1](#req-0141).

###### TST-01.4.1.1

Build y smoke configurados en el repositorio. Vincula [REQ-01.4.1](#req-0141), [CA-01.4.1.1](#ca-01411) y [TSK-01.4.1.1](#tsk-01411). La disponibilidad de un despliegue remoto depende de configurar y verificar el servicio.

## EP-02

Movimiento, combate y shooter. Features de esta épica. [FT-02.1](#ft-021) y [FT-02.2](#ft-022).

### FT-02.1

Físicas de tres carriles. Épica [EP-02](#ep-02). Titular Janine. Rama `feat/janine-ft02.1-lane-physics`. Requisitos [REQ-02.1.1](#req-0211) y [REQ-02.1.2](#req-0212).

#### REQ-02.1.1

Desplazamiento, carriles y energía. Feature [FT-02.1](#ft-021). Criterios [CA-02.1.1.1](#ca-02111) y [CA-02.1.1.2](#ca-02112). [Volver a la matriz](#matriz-maestra).

##### CA-02.1.1.1

- **Dado** El personaje está en un carril exterior.
- **Cuando** intenta avanzar hacia fuera del corredor.
- **Entonces** queda dentro del intervalo discreto de tres carriles y el desplazamiento respeta sus límites.

###### TSK-02.1.1.1

Auditar los límites de cambio de carril y de desplazamiento. Titular Janine. Objetivos `src/domain/state/LaneMovementLogic.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-02.1.1.1](#ca-02111) para [REQ-02.1.1](#req-0211).

###### TST-02.1.1.1

Límites, agotamiento y desplazamiento. Vincula [REQ-02.1.1](#req-0211), [CA-02.1.1.1](#ca-02111) y [TSK-02.1.1.1](#tsk-02111). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

##### CA-02.1.1.2

- **Dado** El personaje agota su estamina durante una carrera.
- **Cuando** suelta sprint, recupera y vuelve a pulsarlo.
- **Entonces** la energía queda en su rango y la carrera se reanuda al recuperar estamina suficiente.

###### TSK-02.1.1.2

Probar recuperación en el umbral y alternancia rápida. Titular Janine. Objetivos `src/domain/state/LaneMovementLogic.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-02.1.1.2](#ca-02112) para [REQ-02.1.1](#req-0211).

###### TST-02.1.1.2

Prueba en los límites del umbral. Vincula [REQ-02.1.1](#req-0211), [CA-02.1.1.2](#ca-02112) y [TSK-02.1.1.2](#tsk-02112). Estado de evidencia: Prueba automatizada. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

#### REQ-02.1.2

Integración física y animación del personaje. Feature [FT-02.1](#ft-021). Criterios [CA-02.1.2.1](#ca-02121) y [CA-02.1.2.2](#ca-02122). [Volver a la matriz](#matriz-maestra).

##### CA-02.1.2.1

- **Dado** Mely entrega las variantes finales del protagonista.
- **Cuando** se cruzan los tres carriles con las animaciones de desplazamiento.
- **Entonces** el cuerpo y su offset caben en cada franja de 120 px y el pivote de contacto coincide al cambiar de carril.

###### TSK-02.1.2.1

Calibrar el cuerpo efectivo y su offset por animación. Titular Janine. Objetivos `src/phaser/entities/PlayerSprite.ts`, `src/phaser/config/LaneConstants.ts`. Dependencia Mely y Leonardo. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-02.1.2.1](#ca-02121) para [REQ-02.1.2](#req-0212).

###### TST-02.1.2.1

Prueba de colisión y desplazamiento por carril. Vincula [REQ-02.1.2](#req-0212), [CA-02.1.2.1](#ca-02121) y [TSK-02.1.2.1](#tsk-02121). Estado de evidencia: Prueba automatizada. Evidencia existente en [player-sprite.test.ts](../tests/unit/player-sprite.test.ts).

##### CA-02.1.2.2

- **Dado** Las animaciones idle, walk, run y switch_lane están cargadas.
- **Cuando** se alternan entrada, sprint e inversión del sentido.
- **Entonces** cada transición selecciona la animación esperada y conserva el punto de apoyo con tolerancia de 1 px.

###### TSK-02.1.2.2

Revisar transiciones y alineación del sprite del jugador. Titular Janine. Objetivos `src/phaser/entities/PlayerSprite.ts`. Dependencia Mely y Leonardo. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-02.1.2.2](#ca-02122) para [REQ-02.1.2](#req-0212).

###### TST-02.1.2.2

Comparación de fotogramas y anclajes. Vincula [REQ-02.1.2](#req-0212), [CA-02.1.2.2](#ca-02122) y [TSK-02.1.2.2](#tsk-02122). Estado de evidencia: Prueba automatizada. Evidencia existente en [player-sprite.test.ts](../tests/unit/player-sprite.test.ts).

### FT-02.2

Combate y shooter. Épica [EP-02](#ep-02). Titular Janine. Rama `feat/janine-ft02.2-combate-shooter`. Requisitos [REQ-02.2.1](#req-0221) y [REQ-02.2.2](#req-0222).

#### REQ-02.2.1

Combate e inventario condicionados a fractura. Feature [FT-02.2](#ft-022). Criterios [CA-02.2.1.1](#ca-02211) y [CA-02.2.1.2](#ca-02212). [Volver a la matriz](#matriz-maestra).

##### CA-02.2.1.1

- **Dado** El jugador tiene un arma equipada.
- **Cuando** intenta atacar en realidad normal o fuera de alcance en fractura.
- **Entonces** el ataque en normal queda bloqueado y en fractura respeta alcance, dirección y carril.

###### TSK-02.2.1.1

Auditar cálculos de alcance y daño. Titular Janine. Objetivos `src/domain/combat/CombatCalculator.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-02.2.1.1](#ca-02211) para [REQ-02.2.1](#req-0221).

###### TST-02.2.1.1

Bloqueo, alcance, carril y dirección. Vincula [REQ-02.2.1](#req-0221), [CA-02.2.1.1](#ca-02211) y [TSK-02.2.1.1](#tsk-02211). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

##### CA-02.2.1.2

- **Dado** El jugador cambia arma o consume objetos.
- **Cuando** se gasta durabilidad, se consume un calmante y se alcanza el tope de inventario.
- **Entonces** la durabilidad queda acotada y el total de calmantes nunca supera su límite.

###### TSK-02.2.1.2

Auditar consumo y límites de inventario. Titular Janine. Objetivos `src/domain/combat/InventorySystem.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-02.2.1.2](#ca-02212) para [REQ-02.2.1](#req-0221).

###### TST-02.2.1.2

Intercambio, durabilidad y límites. Vincula [REQ-02.2.1](#req-0221), [CA-02.2.1.2](#ca-02212) y [TSK-02.2.1.2](#tsk-02212). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

#### REQ-02.2.2

Balance y presentación del shooter. Feature [FT-02.2](#ft-022). Criterios [CA-02.2.2.1](#ca-02221) y [CA-02.2.2.2](#ca-02222). [Volver a la matriz](#matriz-maestra).

##### CA-02.2.2.1

- **Dado** El shooter se inicia con estadísticas de campaña separadas.
- **Cuando** se superan las tres oleadas o se acumulan fallos hasta agotar vida.
- **Entonces** el minijuego registra la victoria o derrota que corresponda y conserva las estadísticas de campaña.

###### TSK-02.2.2.1

Revisar dificultad y estados terminales del shooter. Titular Janine. Objetivos `src/domain/combat/ShooterWaveLogic.ts`. Dependencia —. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-02.2.2.1](#ca-02221) para [REQ-02.2.2](#req-0222).

###### TST-02.2.2.1

Oleadas, victoria, derrota y puntuación aislada. Vincula [REQ-02.2.2](#req-0222), [CA-02.2.2.1](#ca-02221) y [TSK-02.2.2.1](#tsk-02221). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

##### CA-02.2.2.2

- **Dado** La retícula y el arma finales se muestran a escala.
- **Cuando** el cursor dispara al borde de un objetivo y durante la animación de ataque.
- **Entonces** el fallo e impacto respetan los límites definidos y cada acción produce un solo evento de impacto en su fotograma.

###### TSK-02.2.2.2

Calibrar origen del arma, retícula y ventana de impacto. Titular Janine. Objetivos `public/assets/sprites/reticle.png`, `public/assets/sprites/pistol.png`, `src/domain/combat/ShooterWaveLogic.ts`. Dependencia Mely y Leonardo. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-02.2.2.2](#ca-02222) para [REQ-02.2.2](#req-0222).

###### TST-02.2.2.2

Pruebas de contorno y sincronía por disparo. Vincula [REQ-02.2.2](#req-0222), [CA-02.2.2.2](#ca-02222) y [TSK-02.2.2.2](#tsk-02222). Estado de evidencia: Prueba automatizada. Evidencia existente en [content.test.ts](../tests/unit/content.test.ts) y [core.test.ts](../tests/unit/core.test.ts).

## EP-03

Estado, HUD, accesibilidad y localización. Features de esta épica. [FT-03.1](#ft-031) y [FT-03.2](#ft-032).

### FT-03.1

Inestabilidad. Épica [EP-03](#ep-03). Titular María. Rama `feat/maria-ft03.1-inestabilidad`. Requisitos [REQ-03.1.1](#req-0311) y [REQ-03.1.2](#req-0312).

#### REQ-03.1.1

Fractura y enfriamiento. Feature [FT-03.1](#ft-031). Criterios [CA-03.1.1.1](#ca-03111) y [CA-03.1.1.2](#ca-03112). [Volver a la matriz](#matriz-maestra).

##### CA-03.1.1.1

- **Dado** La primera colisión tutorial fuerza una fractura.
- **Cuando** se recupera y se vuelve a intentar fracturar durante el enfriamiento.
- **Entonces** la recuperación queda en 35 y el enfriamiento bloquea otra fractura hasta que termina.

###### TSK-03.1.1.1

Auditar ciclo tutorial y transición postfractura. Titular María. Objetivos `src/domain/state/InstabilityManager.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-03.1.1.1](#ca-03111) para [REQ-03.1.1](#req-0311).

###### TST-03.1.1.1

Tutorial, recuperación y enfriamiento. Vincula [REQ-03.1.1](#req-0311), [CA-03.1.1.1](#ca-03111) y [TSK-03.1.1.1](#tsk-03111). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

##### CA-03.1.1.2

- **Dado** La inestabilidad alcanza su umbral y la dificultad aumenta.
- **Cuando** se supera la última entrada de la escala de dificultad.
- **Entonces** el estado activa la fractura al umbral y la tabla queda saturada en su máximo.

###### TSK-03.1.1.2

Revisar umbral y saturación de la curva. Titular María. Objetivos `src/domain/state/InstabilityManager.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-03.1.1.2](#ca-03112) para [REQ-03.1.1](#req-0311).

###### TST-03.1.1.2

Umbral y saturación de dificultad. Vincula [REQ-03.1.1](#req-0311), [CA-03.1.1.2](#ca-03112) y [TSK-03.1.1.2](#tsk-03112). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

#### REQ-03.1.2

Accesibilidad en cambios de estado. Feature [FT-03.1](#ft-031). Criterios [CA-03.1.2.1](#ca-03121) y [CA-03.1.2.2](#ca-03122). [Volver a la matriz](#matriz-maestra).

##### CA-03.1.2.1

- **Dado** El jugador activa las opciones de reducción visual.
- **Cuando** entra y sale de una fractura.
- **Entonces** los ajustes persisten y la vista consume la preferencia en cada transición.

###### TSK-03.1.2.1

Auditar persistencia y propagación de las preferencias. Titular María. Objetivos `src/phaser/systems/AccessibilityController.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-03.1.2.1](#ca-03121) para [REQ-03.1.2](#req-0312).

###### TST-03.1.2.1

Recarga, preferencias y transición visual. Vincula [REQ-03.1.2](#req-0312), [CA-03.1.2.1](#ca-03121) y [TSK-03.1.2.1](#tsk-03121). Estado de evidencia: Pendiente de ejecución.

##### CA-03.1.2.2

- **Dado** El usuario opera exclusivamente con teclado.
- **Cuando** abre y cierra los menús y vuelve al juego.
- **Entonces** el foco es visible, llega a las acciones principales y vuelve al control del juego.

###### TSK-03.1.2.2

Revisar orden de foco, pausa y reanudación. Titular María. Objetivos `src/phaser/GameApp.ts`, `src/phaser/scenes/MainMenuScene.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-03.1.2.2](#ca-03122) para [REQ-03.1.2](#req-0312).

###### TST-03.1.2.2

Navegación de menús con teclado. Vincula [REQ-03.1.2](#req-0312), [CA-03.1.2.2](#ca-03122) y [TSK-03.1.2.2](#tsk-03122). Estado de evidencia: Pendiente de ejecución.

### FT-03.2

HUD, accesibilidad y localización. Épica [EP-03](#ep-03). Titular María. Rama `feat/maria-ft03.2-hud-accesibilidad-localizacion`. Requisitos [REQ-03.2.1](#req-0321) y [REQ-03.2.2](#req-0322).

#### REQ-03.2.1

HUD y presentación de la información. Feature [FT-03.2](#ft-032). Criterios [CA-03.2.1.1](#ca-03211) y [CA-03.2.1.2](#ca-03212). [Volver a la matriz](#matriz-maestra).

##### CA-03.2.1.1

- **Dado** La vista muestra salud, estamina, inestabilidad, equipo y puntuación.
- **Cuando** el estado del dominio se actualiza mientras se juega.
- **Entonces** cada valor visible coincide con el estado, incluidos sus extremos y la fase corriente.

###### TSK-03.2.1.1

Auditar las señales visibles y su actualización. Titular María. Objetivos `src/phaser/scenes/UIScene.ts`. Dependencia Mely; revisión con Guion. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-03.2.1.1](#ca-03211) para [REQ-03.2.1](#req-0321).

###### TST-03.2.1.1

Prueba visual de métricas y estados límite. Vincula [REQ-03.2.1](#req-0321), [CA-03.2.1.1](#ca-03211) y [TSK-03.2.1.1](#tsk-03211). Estado de evidencia: Pendiente de ejecución.

##### CA-03.2.1.2

- **Dado** La interfaz se abre en cada idioma a 960×540 y 1280×720.
- **Cuando** se revisan menús, HUD, ranking y subtítulos con las cadenas más largas.
- **Entonces** el texto se mantiene legible dentro de su contenedor, sin recorte ni desbordamiento horizontal.

###### TSK-03.2.1.2

Corregir desbordamientos de texto bilingüe y validar con capturas. Titular María. Objetivos `src/style.css`, `src/phaser/scenes/UIScene.ts`, `src/phaser/GameApp.ts`. Dependencia Mely; revisión con Guion. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-03.2.1.2](#ca-03212) para [REQ-03.2.1](#req-0321).

###### TST-03.2.1.2

Capturas de ambas resoluciones e idiomas. Vincula [REQ-03.2.1](#req-0321), [CA-03.2.1.2](#ca-03212) y [TSK-03.2.1.2](#tsk-03212). Estado de evidencia: Pendiente de ejecución.

#### REQ-03.2.2

Paridad ES/EN y cambios de idioma. Feature [FT-03.2](#ft-032). Criterios [CA-03.2.2.1](#ca-03221) y [CA-03.2.2.2](#ca-03222). [Volver a la matriz](#matriz-maestra).

##### CA-03.2.2.1

- **Dado** Se cargan es.json y en.json junto con sus esquemas.
- **Cuando** se valida la estructura y se comparan sus claves.
- **Entonces** ambas fuentes cumplen el esquema y tienen el mismo conjunto de claves exigidas.

###### TSK-03.2.2.1

Auditar claves y entradas de localización. Titular María. Objetivos `public/assets/locales/es.json`, `public/assets/locales/en.json`, `src/phaser/systems/i18n.ts`. Dependencia Daniel, Paula, David y Marco. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-03.2.2.1](#ca-03221) para [REQ-03.2.2](#req-0322).

###### TST-03.2.2.1

Validación de esquemas de localización y balance. Vincula [REQ-03.2.2](#req-0322), [CA-03.2.2.1](#ca-03221) y [TSK-03.2.2.1](#tsk-03221). Estado de evidencia: Base unitaria. Evidencia existente en [content.test.ts](../tests/unit/content.test.ts).

##### CA-03.2.2.2

- **Dado** Historia y Survivor están en curso.
- **Cuando** se cambia entre ES y EN desde el menú.
- **Entonces** cambian la UI y subtítulos visibles sin reiniciar la partida ni conservar cadenas del idioma anterior.

###### TSK-03.2.2.2

Revisar idioma activo y textos dinámicos con Guion. Titular María. Objetivos `src/phaser/GameApp.ts`, `src/phaser/systems/i18n.ts`, `public/assets/locales/`. Dependencia Daniel, Paula, David y Marco. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-03.2.2.2](#ca-03222) para [REQ-03.2.2](#req-0322).

###### TST-03.2.2.2

Cambio de idioma con partida activa. Vincula [REQ-03.2.2](#req-0322), [CA-03.2.2.2](#ca-03222) y [TSK-03.2.2.2](#tsk-03222). Estado de evidencia: Pendiente de ejecución.

## EP-04

Multitudes, persecución y El Edificio. Features de esta épica. [FT-04.1](#ft-041) y [FT-04.2](#ft-042).

### FT-04.1

Generación de multitudes. Épica [EP-04](#ep-04). Titular Britt. Rama `feat/britt-ft04.1-multitudes`. Requisitos [REQ-04.1.1](#req-0411) y [REQ-04.1.2](#req-0412).

#### REQ-04.1.1

Generación con carriles transitables. Feature [FT-04.1](#ft-041). Criterios [CA-04.1.1.1](#ca-04111) y [CA-04.1.1.2](#ca-04112). [Volver a la matriz](#matriz-maestra).

##### CA-04.1.1.1

- **Dado** El generador recibe semillas reproducibles y densidades de su escala.
- **Cuando** produce grupos sucesivos.
- **Entonces** reserva al menos un corredor continuo al cruzar cada formación.

###### TSK-04.1.1.1

Auditar la garantía de un carril libre. Titular Britt. Objetivos `src/domain/ai/CrowdGenerator.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-04.1.1.1](#ca-04111) para [REQ-04.1.1](#req-0411).

###### TST-04.1.1.1

Corredor continuo por formación y densidad. Vincula [REQ-04.1.1](#req-0411), [CA-04.1.1.1](#ca-04111) y [TSK-04.1.1.1](#tsk-04111). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

##### CA-04.1.1.2

- **Dado** Se alcanza la densidad máxima repetidamente.
- **Cuando** se encadenan grupos con distintas semillas y cambios de tramo.
- **Entonces** cada grupo ofrece una ruta navegable antes de que llegue un obstáculo.

###### TSK-04.1.1.2

Ampliar pruebas de continuidad en densidad alta. Titular Britt. Objetivos `src/domain/ai/CrowdGenerator.ts`. Dependencia —. Fase [FASE-1](../planning/roadmap.md#fase-1). Verifica [CA-04.1.1.2](#ca-04112) para [REQ-04.1.1](#req-0411).

###### TST-04.1.1.2

Batería de semillas de densidad alta. Vincula [REQ-04.1.1](#req-0411), [CA-04.1.1.2](#ca-04112) y [TSK-04.1.1.2](#tsk-04112). Estado de evidencia: Pendiente de ejecución.

#### REQ-04.1.2

Multitudes y ascensor. Feature [FT-04.1](#ft-041). Criterios [CA-04.1.2.1](#ca-04121) y [CA-04.1.2.2](#ca-04122). [Volver a la matriz](#matriz-maestra).

##### CA-04.1.2.1

- **Dado** El jugador atraviesa El Edificio.
- **Cuando** se activa el ascensor para generar un grupo.
- **Entonces** aparecen NPC del ascensor y queda un corredor disponible.

###### TSK-04.1.2.1

Auditar la generación del ascensor en el estado de juego. Titular Britt. Objetivos `src/domain/state/GameState.ts`. Dependencia —. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-04.1.2.1](#ca-04121) para [REQ-04.1.2](#req-0412).

###### TST-04.1.2.1

Ascensor y corredor libre. Vincula [REQ-04.1.2](#req-0412), [CA-04.1.2.1](#ca-04121) y [TSK-04.1.2.1](#tsk-04121). Estado de evidencia: Base unitaria. Evidencia existente en [campaign.test.ts](../tests/unit/campaign.test.ts).

##### CA-04.1.2.2

- **Dado** Los NPC están repartidos en las tres plantas.
- **Cuando** se cambia de planta o de carril junto al ascensor.
- **Entonces** los NPC conservan carril válido y la presentación rechaza entidades que no correspondan a la planta actual.

###### TSK-04.1.2.2

Revisar coordenadas y alcance de NPC por planta. Titular Britt. Objetivos `src/domain/state/GameState.ts`, `src/phaser/entities/PedestrianEntity.ts`. Dependencia Mapas Tiled de Leonardo. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-04.1.2.2](#ca-04122) para [REQ-04.1.2](#req-0412).

###### TST-04.1.2.2

Integración de planta y ascensor. Vincula [REQ-04.1.2](#req-0412), [CA-04.1.2.2](#ca-04122) y [TSK-04.1.2.2](#tsk-04122). Estado de evidencia: Pendiente de ejecución.

#### REQ-04.1.3

Variedad y evasión de multitudes en La Calle y Survivor. Jairo implementa en `feat/jairo-multitudes-carriles`. Britt revisa los cambios de sus rutas. Se preservan los criterios de [REQ-04.1.1](#req-0411) y el comportamiento del Edificio asociado a [FT-04.2](#ft-042).

##### CA-04.1.3.1

**Distribución de NPC.**

- **Dado que** se juegan La Calle y Survivor fuera del tutorial.
- **Cuando** se generan varios tramos con densidad suficiente.
- **Entonces** los tres carriles reciben NPC a lo largo de la secuencia y cada formación ocupa como máximo dos carriles.

###### TSK-04.1.3.1

Variar las formaciones y rotar el carril libre por tramos. Responsable Jairo. Objetivo `src/domain/ai/CrowdGenerator.ts`. [FASE-4](../planning/roadmap.md#fase-4).

###### TST-04.1.3.1

Verificado con las semillas 1, 17, 42 y 99 a densidades 23 y 96. El patrón anterior excluye el carril superior y el nuevo usa los tres a lo largo de la secuencia, con uno o dos NPC por formación. Las partidas simuladas confirman la rotación en La Calle y Survivor. [Pruebas del generador](../tests/unit/crowd-routes.test.ts) · [Pruebas de campaña](../tests/unit/campaign.test.ts).

##### CA-04.1.3.2

**Continuidad del corredor.**

- **Dado que** el jugador tiene estamina agotada y se aproxima a dos formaciones consecutivas.
- **Cuando** cambia el carril libre.
- **Entonces** existe una trayectoria alcanzable a velocidad normal con el margen real de colisión, incluso si la salida requiere dos cambios de carril.

###### TSK-04.1.3.2

Escalonar los NPC y dejar distancia de transición antes de mover el corredor. Responsable Jairo. Objetivo `src/domain/state/GameState.ts`. [FASE-4](../planning/roadmap.md#fase-4).

###### TST-04.1.3.2

Verificado con comandos de cambio de carril y avance a velocidad de marcha. Las pruebas cubren cambios de dos carriles sin perder vida y miden el tiempo entre los límites de colisión de formaciones consecutivas. El mínimo se calcula con dos radios de contacto de 46 px y un margen de 0,35 s de reacción más 0,18 s por carril. [Pruebas de campaña](../tests/unit/campaign.test.ts).

##### CA-04.1.3.3

**Progresión de dificultad.**

- **Dado que** el jugador supera el tutorial o avanza de oleada.
- **Cuando** aumenta la presión de las multitudes.
- **Entonces** varían la frecuencia y los patrones de forma gradual y se conserva una ruta de evasión sin sprint.

###### TSK-04.1.3.3

Calibrar cadencia y densidad para Historia y Survivor sin cambiar sus objetivos. Responsable Jairo. Objetivo `src/domain/config/balance.json`. [FASE-4](../planning/roadmap.md#fase-4).

###### TST-04.1.3.3

Verificado con las mismas semillas para comparar el patrón fijo y el rotativo. La cadencia se acelera con la densidad y con las oleadas, con un intervalo base mínimo de 0,85 s. La separación del corredor puede retrasar el siguiente grupo. Una partida simulada de Survivor llegó a la oleada 26 o superior sin perder vida y sin correr. [Pruebas de cadencia](../tests/unit/crowd-routes.test.ts) · [Pruebas de campaña](../tests/unit/campaign.test.ts).

##### CA-04.1.3.4

**Legibilidad en Fractura.**

- **Dado que** hay una formación próxima.
- **Cuando** se juega en Normal y Fractura con reducción de destellos activada y desactivada.
- **Entonces** el hueco y las amenazas se distinguen con tiempo para maniobrar en las cuatro combinaciones.

###### TSK-04.1.3.4

Probar la presentación y documentar hallazgos antes de proponer cambios visuales. Responsable Jairo. Objetivo `src/phaser/scenes/PlayScene.ts`. [FASE-4](../planning/roadmap.md#fase-4).

###### TST-04.1.3.4

Verificado en Chromium a 1280 × 720 con la compilación de esta rama. En La Calle después del tutorial y en Survivor se preparó la misma formación a densidad alta. Por teclado se tomó el carril libre y se avanzó hacia el grupo. En las ocho combinaciones de modo, realidad y reducción de destellos se distinguieron el hueco y los personajes, con vida 100/100 y una separación de al menos 549 px al capturar. En Fractura se observaron ojos blancos y rojos en los carriles ocupados. La prueba visual usa los recursos de la base de esta rama.

### FT-04.2

Persecución, escondites y escaleras. Épica [EP-04](#ep-04). Titular Britt. Rama `feat/britt-ft04.2-persecucion-escondites`. Requisitos [REQ-04.2.1](#req-0421) y [REQ-04.2.2](#req-0422).

#### REQ-04.2.1

Persecución y mutación Policía/Sombra. Feature [FT-04.2](#ft-042). Criterios [CA-04.2.1.1](#ca-04211) y [CA-04.2.1.2](#ca-04212). [Volver a la matriz](#matriz-maestra).

##### CA-04.2.1.1

- **Dado** El perseguidor alcanza al jugador o vence el cronómetro.
- **Cuando** se resuelve cada condición de forma independiente.
- **Entonces** el juego diferencia captura de tiempo agotado.

###### TSK-04.2.1.1

Validar razones de derrota y transición de persecución. Titular Britt. Objetivos `src/domain/state/GameState.ts`, `src/domain/ai/PursuerLogic.ts`. Dependencia —. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-04.2.1.1](#ca-04211) para [REQ-04.2.1](#req-0421).

###### TST-04.2.1.1

Captura y tiempo agotado. Vincula [REQ-04.2.1](#req-0421), [CA-04.2.1.1](#ca-04211) y [TSK-04.2.1.1](#tsk-04211). Estado de evidencia: Base unitaria. Evidencia existente en [campaign.test.ts](../tests/unit/campaign.test.ts).

##### CA-04.2.1.2

- **Dado** El perseguidor sigue al jugador y este cambia de carril o se esconde.
- **Cuando** se actualiza la persecución.
- **Entonces** el perseguidor ajusta su trayectoria, pierde la línea de visión en el escondite y respeta el radio de captura.

###### TSK-04.2.1.2

Auditar trayectoria, visión y captura. Titular Britt. Objetivos `src/domain/ai/PursuerLogic.ts`, `src/phaser/entities/PursuerEntity.ts`. Dependencia —. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-04.2.1.2](#ca-04212) para [REQ-04.2.1](#req-0421).

###### TST-04.2.1.2

Seguimiento, ocultación y captura. Vincula [REQ-04.2.1](#req-0421), [CA-04.2.1.2](#ca-04212) y [TSK-04.2.1.2](#tsk-04212). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

#### REQ-04.2.2

Escondites y progresión por escaleras. Feature [FT-04.2](#ft-042). Criterios [CA-04.2.2.1](#ca-04221) y [CA-04.2.2.2](#ca-04222). [Volver a la matriz](#matriz-maestra).

##### CA-04.2.2.1

- **Dado** Hay puertas cerradas y escondites disponibles.
- **Cuando** el jugador entra, sale o supera el tiempo permitido.
- **Entonces** la puerta cerrada se rechaza, el escondite expira y se puede salir.

###### TSK-04.2.2.1

Auditar disponibilidad, ocupación y temporizador de escondites. Titular Britt. Objetivos `src/domain/ai/HideoutDoorLogic.ts`. Dependencia —. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-04.2.2.1](#ca-04221) para [REQ-04.2.2](#req-0422).

###### TST-04.2.2.1

Puerta cerrada, salida y expiración. Vincula [REQ-04.2.2](#req-0422), [CA-04.2.2.1](#ca-04221) y [TSK-04.2.2.1](#tsk-04221). Estado de evidencia: Base unitaria. Evidencia existente en [core.test.ts](../tests/unit/core.test.ts).

##### CA-04.2.2.2

- **Dado** El mapa completo de El Edificio está cargado.
- **Cuando** se alcanza el marcador de escaleras de cada planta y se usa E.
- **Entonces** aparece la acción correcta, se avanza una sola planta y se puede salir en la tercera.

###### TSK-04.2.2.2

Corregir y verificar el disparador de escaleras sobre el mapa completo con el titular de Tiled. Titular Britt. Objetivos `src/domain/state/GameState.ts`, `src/phaser/entities/InteractableItem.ts`. Dependencia Mapas Tiled de Leonardo y Guion. Fase [FASE-2](../planning/roadmap.md#fase-2). Verifica [CA-04.2.2.2](#ca-04222) para [REQ-04.2.2](#req-0422).

###### TST-04.2.2.2

Chromium con mapa completo y controles normales. Vincula [REQ-04.2.2](#req-0422), [CA-04.2.2.2](#ca-04222) y [TSK-04.2.2.2](#tsk-04222). Estado de evidencia: Pendiente de ejecución.

## EP-05

Realidad alterna, audio y narrativa. Features de esta épica. [FT-05.1](#ft-051) y [FT-05.2](#ft-052).

### FT-05.1

Realidad y activos visuales. Épica [EP-05](#ep-05). Titular Leonardo. Rama `feat/leonardo-ft05.1-realidad-activos`. Requisitos [REQ-05.1.1](#req-0511) y [REQ-05.1.2](#req-0512).

#### REQ-05.1.1

Activos visuales, atlas y Tiled. Feature [FT-05.1](#ft-051). Criterios [CA-05.1.1.1](#ca-05111) y [CA-05.1.1.2](#ca-05112). [Volver a la matriz](#matriz-maestra).

##### CA-05.1.1.1

- **Dado** Se cargan los atlas y mapas Tiled versionados.
- **Cuando** se comprueban las dimensiones de los frames y los valores de carril de los marcadores.
- **Entonces** cada frame queda dentro del atlas y todos los marcadores tienen carril válido.

###### TSK-05.1.1.1

Validar atlas y datos de mapas antes de sustituir recursos. Titular Leonardo. Objetivos `public/assets/sprites/characters.json`, `public/assets/tilemaps/`. Dependencia Mely; mapas con Guion. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-05.1.1.1](#ca-05111) para [REQ-05.1.1](#req-0511).

###### TST-05.1.1.1

Atlas dentro de textura y carriles válidos. Vincula [REQ-05.1.1](#req-0511), [CA-05.1.1.1](#ca-05111) y [TSK-05.1.1.1](#tsk-05111). Estado de evidencia: Base unitaria. Evidencia existente en [content.test.ts](../tests/unit/content.test.ts).

##### CA-05.1.1.2

- **Dado** Mely y Guion entregan los activos definitivos.
- **Cuando** se importan los sprite sheets y mapas de Tiled a la vista.
- **Entonces** todas las referencias resuelven, los mapas cargan y los anclajes Normal/Fractura coinciden con tolerancia de 1 px.

###### TSK-05.1.1.2

Integrar medios definitivos y alinear el origin. Titular Leonardo. Objetivos `public/assets/sprites/characters.png`, `public/assets/sprites/characters.json`, `public/assets/tilemaps/`. Dependencia Mely; mapas con Guion. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-05.1.1.2](#ca-05112) para [REQ-05.1.1](#req-0511).

###### TST-05.1.1.2

Inspección de anclajes y carga completa. Vincula [REQ-05.1.1](#req-0511), [CA-05.1.1.2](#ca-05112) y [TSK-05.1.1.2](#tsk-05112). Estado de evidencia: Pendiente de ejecución.

#### REQ-05.1.2

PostFX y distinción visual de realidad. Feature [FT-05.1](#ft-051). Criterios [CA-05.1.2.1](#ca-05121) y [CA-05.1.2.2](#ca-05122). [Volver a la matriz](#matriz-maestra).

##### CA-05.1.2.1

- **Dado** La escena tiene entidades en el mismo punto de referencia.
- **Cuando** se conmuta entre Normal y Fractura.
- **Entonces** la posición se conserva, los ojos y siluetas siguen distinguibles y cada filtro responde al cambio.

###### TSK-05.1.2.1

Calibrar shaders y PostFX con los recursos definitivos. Titular Leonardo. Objetivos `src/phaser/systems/PostFXPipeline.ts`. Dependencia Mely; mapas con Guion. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-05.1.2.1](#ca-05121) para [REQ-05.1.2](#req-0512).

###### TST-05.1.2.1

Capturas comparadas de ambas realidades. Vincula [REQ-05.1.2](#req-0512), [CA-05.1.2.1](#ca-05121) y [TSK-05.1.2.1](#tsk-05121). Estado de evidencia: Pendiente de ejecución.

##### CA-05.1.2.2

- **Dado** Las opciones de reducción visual están activas.
- **Cuando** se reproduce la entrada a Fractura y el regreso.
- **Entonces** se reducen destellos y sacudidas de acuerdo con la preferencia y el contraste sigue siendo legible.

###### TSK-05.1.2.2

Auditar PostFX en modo estándar y reducido con María. Titular Leonardo. Objetivos `src/phaser/systems/PostFXPipeline.ts`. Dependencia Mely; mapas con Guion. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-05.1.2.2](#ca-05122) para [REQ-05.1.2](#req-0512).

###### TST-05.1.2.2

Verificación visual y de accesibilidad. Vincula [REQ-05.1.2](#req-0512), [CA-05.1.2.2](#ca-05122) y [TSK-05.1.2.2](#tsk-05122). Estado de evidencia: Pendiente de ejecución.

### FT-05.3

Voz contextual del cuy. Épica [EP-05](#ep-05). Titular Jairo. Rama `codex/jairo-cierre-jugable`. Requisito [REQ-05.3.1](#req-0531).

#### REQ-05.3.1

La voz del cuy acompaña una interacción de juego elegida y no se repite de forma no intencionada durante la partida. Criterios [CA-05.3.1.1](#ca-05311). [Volver a la matriz](#matriz-maestra).

##### CA-05.3.1.1

- **Dado** La partida activa no ha reproducido la indicación de voz contextual.
- **Cuando** se recoge un arma.
- **Entonces** se reproduce el clip asociado una vez y la recogida de otros objetos no dispara esa línea.

###### TSK-05.3.1.1

Integrar el clip de voz del cuy y vincularlo al evento de recogida de arma. Titular Jairo. Objetivos `src/phaser/GameApp.ts`, `public/assets/audio/voice/`. Dependencia voz provista por equipo creativo. Fase [FASE-4](../planning/roadmap.md#fase-4). Verifica [CA-05.3.1.1](#ca-05311) para [REQ-05.3.1](#req-0531).

###### TST-05.3.1.1

Pruebas unitarias de deduplicación y selección de clip. Vincula [REQ-05.3.1](#req-0531), [CA-05.3.1.1](#ca-05311) y [TSK-05.3.1.1](#tsk-05311). La mezcla audible y sincronía final requieren verificación durante una partida.

### FT-05.4

Cámara, capas y presentación durante el juego. Épica [EP-05](#ep-05). Titular Jairo. Rama `codex/jairo-cierre-jugable`. Requisito [REQ-05.4.1](#req-0541).

#### REQ-05.4.1

La cámara y las capas de presentación acompañan el movimiento y responden a las preferencias de accesibilidad sin desalinear los elementos de juego. Criterios [CA-05.4.1.1](#ca-05411). [Volver a la matriz](#matriz-maestra).

##### CA-05.4.1.1

- **Dado** La cámara se desplaza y están habilitados los ajustes de movimiento.
- **Cuando** el jugador se mueve, recibe un golpe o cambia de realidad.
- **Entonces** el temblor se aplica según preferencia y las capas de juego conservan su alineación.

###### TSK-05.4.1.1

Integrar el comportamiento de cámara y presentación asociado a la campaña. Titular Jairo. Objetivos `src/phaser/scenes/PlayScene.ts`, `src/phaser/scenes/UIScene.ts`, `src/style.css`. Dependencia capas transparentes de arte para el efecto de parallax. Fase [FASE-4](../planning/roadmap.md#fase-4). Verifica [CA-05.4.1.1](#ca-05411) para [REQ-05.4.1](#req-0541).

###### TST-05.4.1.1

Pruebas unitarias de preferencias, capas y cámara. Vincula [REQ-05.4.1](#req-0541), [CA-05.4.1.1](#ca-05411) y [TSK-05.4.1.1](#tsk-05411). Alineación visual durante movimiento queda pendiente de partida humana.

### FT-05.2

Audio y narrativa. Épica [EP-05](#ep-05). Titular Leonardo. Rama `feat/leonardo-ft05.2-audio-narrativa`. Requisitos [REQ-05.2.1](#req-0521) y [REQ-05.2.2](#req-0522).

#### REQ-05.2.1

Audio dinámico, BGM y efectos. Feature [FT-05.2](#ft-052). Criterios [CA-05.2.1.1](#ca-05211) y [CA-05.2.1.2](#ca-05212). [Volver a la matriz](#matriz-maestra).

##### CA-05.2.1.1

- **Dado** Las mezclas Normal/Fractura definitivas tienen BPM y puntos de bucle medidos.
- **Cuando** se conmuta la realidad en el mismo pulso.
- **Entonces** OGG y MP3 mantienen fase de mezcla y completan dos ciclos sin cortes audibles.

###### TSK-05.2.1.1

Calibrar crossfades WebAudio al BPM real y probar los dos códecs. Titular Leonardo. Objetivos `src/phaser/systems/AudioMixerController.ts`, `public/assets/audio/bgm/`. Dependencia Angel y Amaru. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-05.2.1.1](#ca-05211) para [REQ-05.2.1](#req-0521).

###### TST-05.2.1.1

Captura de audio y comparación de transiciones. Vincula [REQ-05.2.1](#req-0521), [CA-05.2.1.1](#ca-05211) y [TSK-05.2.1.1](#tsk-05211). Estado de evidencia: Pendiente de ejecución.

##### CA-05.2.1.2

- **Dado** Se integran SFX definitivos y voces del cuy.
- **Cuando** se activan sus eventos desde jugabilidad y narrativa.
- **Entonces** cada evento reproduce el clip esperado una vez, con ganancia y ventana de sincronización documentadas.

###### TSK-05.2.1.2

Sustituir SFX y voces y revisar su mezcla. Titular Leonardo. Objetivos `src/phaser/systems/AudioMixerController.ts`, `public/assets/audio/sfx/`, `public/assets/audio/voice/`. Dependencia Angel y Amaru. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-05.2.1.2](#ca-05212) para [REQ-05.2.1](#req-0521).

###### TST-05.2.1.2

Prueba de la tabla evento → clip. Vincula [REQ-05.2.1](#req-0521), [CA-05.2.1.2](#ca-05212) y [TSK-05.2.1.2](#tsk-05212). Estado de evidencia: Pendiente de ejecución.

#### REQ-05.2.2

Burbujas y revelación. Feature [FT-05.2](#ft-052). Criterios [CA-05.2.2.1](#ca-05221) y [CA-05.2.2.2](#ca-05222). [Volver a la matriz](#matriz-maestra).

##### CA-05.2.2.1

- **Dado** Una escena reproduce una línea de diálogo.
- **Cuando** se mueve el personaje y cambia el idioma disponible.
- **Entonces** la burbuja ancla al personaje, conserva legibilidad y acompaña la línea correspondiente.

###### TSK-05.2.2.1

Ajustar posición, salto de línea y sincronía narrativa. Titular Leonardo. Objetivos `src/phaser/systems/DialogueBubbleRenderer.ts`. Dependencia Guion, Angel y Amaru. Fase [FASE-3](../planning/roadmap.md#fase-3). Verifica [CA-05.2.2.1](#ca-05221) para [REQ-05.2.2](#req-0522).

###### TST-05.2.2.1

Burbujas con movimiento e idioma alterno. Vincula [REQ-05.2.2](#req-0522), [CA-05.2.2.1](#ca-05221) y [TSK-05.2.2.1](#tsk-05221). Estado de evidencia: Pendiente de ejecución.

##### CA-05.2.2.2

- **Dado** El equipo dispone de voces y subtítulos finales en las dos variantes.
- **Cuando** completa la revelación del cuy incluyendo avance rápido de líneas.
- **Entonces** la sincronía se mantiene y la secuencia permite llegar al final de Historia con ambos idiomas.

###### TSK-05.2.2.2

Integrar locuciones finales y validar cierre narrativo. Titular Leonardo. Objetivos `src/phaser/systems/DialogueBubbleRenderer.ts`, `public/assets/audio/voice/`. Dependencia Guion, Angel y Amaru. Fase [FASE-4](../planning/roadmap.md#fase-4). Verifica [CA-05.2.2.2](#ca-05222) para [REQ-05.2.2](#req-0522).

###### TST-05.2.2.2

Recorrido final con voces y subtítulos definitivos. Vincula [REQ-05.2.2](#req-0522), [CA-05.2.2.2](#ca-05222) y [TSK-05.2.2.2](#tsk-05222). Estado de evidencia: Pendiente de ejecución.

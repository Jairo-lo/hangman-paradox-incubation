# Hangman Paradox

Juego web de terror psicológico, acción y evasión lateral para escritorio con teclado y ratón. Un hombre sin recuerdos sigue una voz hasta su apartamento. Durante las fracturas debe distinguir personas reales de amenazas imaginarias y decidir si esquivar, correr o combatir.

- **Historia** abarca La Calle, El Edificio y El Apartamento. El cierre revela al cuy y la salida por la azotea.
- **Survivor** usa oleadas, cronómetro, puntuación y clasificación por despliegue.
- **Línea base**. Phaser, TypeScript, Vite, Vitest, Docker y Fastify/PostgreSQL. Los medios actuales son provisionales y la adaptación final se asigna por dominio.

## Equipo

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

## Organización del trabajo

La [matriz maestra](../specs/README.md#matriz-maestra) conecta épicas, features, requisitos, criterios Dado/Cuando/Entonces, tareas y pruebas. Cada fila identifica su rama, titular, archivos, dependencia creativa y fase. Jairo mantiene el bus de eventos. La [propiedad exclusiva](../specs/README.md#propiedad-exclusiva) define quién autoriza cambios por ruta.

Cada PR enlaza sus IDs y aporta verificación manual y automatizada. Se requieren dos aprobaciones, cobertura ≥ 90 % por módulo ejecutable del dominio y CI verde. [Plantilla de PR](../.github/PULL_REQUEST_TEMPLATE.md)

```mermaid
flowchart LR
    Input[Teclado y ratón] --> Bus[TypedEventBus]
    Bus --> Domain[Dominio TypeScript]
    Domain --> Bus
    Bus --> View[Phaser y HUD]
    Bus --> HTTP[Cliente HTTP]
    HTTP --> API[Fastify]
    API --> Data[(PostgreSQL)]
```

La carpeta local `Incubación` contiene las referencias del equipo. El respaldo de Unity se conserva localmente. Ambas rutas están excluidas del repositorio.

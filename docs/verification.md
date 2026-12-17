# Verificación y entrega

## Evidencia técnica local

- Vitest ejecutó 19 pruebas. El dominio obtuvo 98,90 % en líneas, 98,46 % en sentencias, 96,07 % en ramas y 98,79 % en funciones. Cada módulo ejecutable superó el 90 % en las cuatro métricas.
- TypeScript, ESLint, Prettier y los builds locales del cliente y del backend finalizaron correctamente.
- La API ejecutada con PostgreSQL aceptó una publicación válida, mantuvo el reintento idempotente, devolvió la clasificación y rechazó datos inválidos.
- La auditoría de dependencias de producción devolvió cero avisos.
- Se verificaron la integridad del ZIP y los recursos compilados.

## Reproducir

Los comandos locales requieren Node.js 22.12 o superior. Las imágenes Docker usan Node.js 22.

```sh
npm ci
npm run lint
npm run test:coverage
npm run build
npm run build:backend
docker compose run --build --rm ci-test-runner
docker compose --profile production up --build --wait phaser-prod
python tools/smoke-api.py
python tools/smoke-browser.py
python tools/smoke-browser.py --campaign
python tools/package-release.py
```

Las pruebas de navegador requieren Python Playwright con Chromium instalado. El modo `--campaign` prueba controles y rutas de la campaña con renderizado Canvas, reloj acelerado y distancias reducidas mediante fixtures en el navegador. El paquete web conserva los mapas completos. La comprobación normal usa la selección automática de renderer. La prueba de API crea datos sintéticos en la instancia indicada.

El ZIP web contiene `index.html` en la raíz y recursos con rutas relativas. Sírvelo con un servidor HTTP. Para clasificación y telemetría, pon Fastify y PostgreSQL detrás de la ruta `/api` del mismo origen. La imagen Nginx de Compose ya incluye ese enrutamiento.

## Correcciones de cierre

Ejecuta todos los casos y registra commit, resultado y evidencia en la [matriz y registro de correcciones](correcciones-cierre.md#registro-de-ejecución). La aceptación incluye pruebas automáticas, revisión visual y de audio, y partidas humanas completas en la versión integrada.

## Validación humana de Fase 4

Antes de empezar, registra el commit de `develop`, el navegador y el idioma de cada partida. Abre la compilación de producción con los mapas completos. En cada caso anota el resultado observado, los pasos para repetirlo y, si ayuda a explicar el resultado, adjunta una captura o un video al TST de la matriz.

| Recorrido                      | Evidencia de aceptación                                                                                                                                                                                                                                                                                            | Responsable de revisar el resultado |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| La Calle                       | Recorrer los tres carriles y usar el corredor libre en multitudes densas ([CA-02.1.1.1](../specs/README.md#ca-02111), [CA-04.1.1.1](../specs/README.md#ca-04111)).                                                                                                                                                 | Janine y Britt                      |
| El Edificio completo           | Activar el ascensor, probar persecución y puertas, subir una planta por cada interacción con las escaleras y salir en la tercera ([CA-04.1.2.1](../specs/README.md#ca-04121), [CA-04.2.1.2](../specs/README.md#ca-04212), [CA-04.2.2.1](../specs/README.md#ca-04221), [CA-04.2.2.2](../specs/README.md#ca-04222)). | Britt                               |
| Apartamento y shooter          | Perder y restaurar el punto de control con los contadores conservados. Repetir la partida, ganar y llegar a la revelación ([CA-01.2.1.1](../specs/README.md#ca-01211), [CA-01.2.1.2](../specs/README.md#ca-01212)).                                                                                                | Jairo y Janine                      |
| Survivor                       | Completar oleadas, comprobar sus recompensas y publicar un puntaje. Verificar el reintento y la consulta de clasificación con la prueba de API ([CA-01.2.2.1](../specs/README.md#ca-01221), [CA-01.2.2.2](../specs/README.md#ca-01222)).                                                                           | Jairo                               |
| Presentación y cierre en ES/EN | Revisar el HUD y la navegación por teclado. Comparar Normal y Fractura con y sin reducción visual, y saltar una línea con voz antes de confirmar el final en ambos idiomas ([CA-03.2.1.1](../specs/README.md#ca-03211), [CA-05.1.2.2](../specs/README.md#ca-05122), [CA-05.2.2.2](../specs/README.md#ca-05222)).   | María y Leonardo                    |

**Validación técnica previa a la integración.** Con la combinación local de `develop` (`0bc3c28`) y las ramas de gobernanza, campaña y documentación, pasaron 44 pruebas, lint, compilaciones y la prueba de clasificación por Nginx y PostgreSQL. En Chromium se inició desde un punto de control en El Edificio para probar el mapa completo. Por teclado se subió una planta en cada escalera y se salió desde la tercera. Se abrió el cajón, se ganó el shooter y se llegó al final de Historia en inglés. El recorrido automatizado con distancias reducidas se detuvo en las escaleras en esta ejecución. Quedan por registrar el recorrido humano completo y la aceptación bilingüe con los recursos definitivos.

El equipo creativo debe revisar legibilidad de las dos realidades, interpretación y acento del cuy, mezcla y coherencia artística. Usa la opción de telemetría previa a cada sesión. En una instancia de pruebas se puede consultar el resultado agregado con:

```sh
docker compose exec -T postgres psql -U hangman -d hangman < backend/playtest-report.sql
```

Compara tiempo por nivel, causas de derrota, víctimas y oleadas alcanzadas. La calibración necesita perfiles de jugador nuevos y habituales y una revisión explícita de personas sensibles al movimiento. El congelamiento y el envío oficial requieren aprobación del equipo. GitHub se configura de acuerdo con [la guía de gobernanza](github.md).

## Entorno de desarrollo

El cliente se compila con Vite 5. La versión adicional de Vite en el lockfile corresponde a Vitest. El servidor de desarrollo escucha en loopback fuera de Docker y el puerto publicado por Compose también está limitado a loopback. Vite 5 conserva avisos de seguridad de herramientas de desarrollo, por lo que la compilación estática se sirve con Nginx para las pruebas compartidas y la publicación.

## Controles de combate y evidencia visual

- Las franjas jugables usan índices internos `0`, `1` y `2`, equivalentes a los carriles visibles `1`, `2` y `3`. El jugador, los marcadores de objetos y las colisiones convierten el mismo índice mediante `laneY`.
- Al acercarse a una rama, botella, piedra o hacha aparece `[E] Recoger <objeto>` (o su equivalente en inglés). Tras recogerla, el HUD conserva el nombre y la durabilidad y muestra `[Clic] Atacar` durante Fractura.
- En el shooter, `[Clic] Disparar` permanece visible. El arma se voltea verticalmente al apuntar hacia la izquierda, mantiene el pivote en la empuñadura y dibuja el trazador desde la boca del cañón hasta el cursor.
- Los golpes a peatones y amenazas muestran números de daño, destello, partículas y una barra de vida sobre el objetivo. El daño recibido por el jugador muestra un número rojo, una ráfaga roja y una vibración breve de cámara respetando la opción de reducir vibración.

Para aceptar manualmente estos cambios, registra el commit de `develop`, recorre los tres carriles y recoge al menos una rama y una botella, entra en Fractura, apunta a ambos lados y verifica el trazador, y provoca una colisión para comprobar el feedback de daño.

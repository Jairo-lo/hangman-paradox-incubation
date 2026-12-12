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

## Validación humana de Fase 4

El equipo creativo debe revisar legibilidad de las dos realidades, interpretación y acento del cuy, mezcla y coherencia artística. Usa la opción de telemetría previa a cada sesión. En una instancia de pruebas se puede consultar el resultado agregado con:

```sh
docker compose exec -T postgres psql -U hangman -d hangman < backend/playtest-report.sql
```

Compara tiempo por nivel, causas de derrota, víctimas y oleadas alcanzadas. La calibración necesita perfiles de jugador nuevos y habituales y una revisión explícita de personas sensibles al movimiento. El congelamiento y el envío oficial requieren aprobación del equipo. GitHub se configura de acuerdo con [la guía de gobernanza](github.md).

## Entorno de desarrollo

El cliente se compila con Vite 5. La versión adicional de Vite en el lockfile corresponde a Vitest. El servidor de desarrollo escucha en loopback fuera de Docker y el puerto publicado por Compose también está limitado a loopback. Vite 5 conserva avisos de seguridad de herramientas de desarrollo, por lo que la compilación estática se sirve con Nginx para las pruebas compartidas y la publicación.

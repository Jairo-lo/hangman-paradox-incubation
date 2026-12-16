## Por dónde empezar

¿Eres del equipo? Empieza por la [guía del equipo](docs/guia-equipo/guia.html) para clonar, arrancar y desarrollar tu parte. Versión visual en `docs/guia-equipo/guia.html`.

[Carpeta de recursos del equipo en Google Drive](https://drive.google.com/drive/folders/1_2CziUkvQBVitUaitw5fNgv83SNUWkzM?usp=drive_link). Consulta los archivos que correspondan a tu tarea antes de incorporarlos a tu rama.

1. [Qué es y para quién](docs/00-project-overview.md).
2. [Las reglas que no se rompen](docs/05-business-rules.md).
3. [Qué está decidido y qué falta](decisions/README.md).
4. [Cómo se trabaja](specs/README.md).
5. [Qué sigue](planning/roadmap.md).

## Probar el último develop

Abre Docker Desktop o inicia Docker Engine. Clona el repositorio una vez con tu cuenta de GitHub y abre la carpeta. Si tienes cambios en curso, guárdalos en tu rama antes de cambiar a `develop`. Ejecuta estos comandos desde la raíz del repositorio:

```sh
git switch develop && git pull --ff-only origin develop && docker compose --profile production up --build --wait phaser-prod
```

Abre [el juego en tu computadora](http://localhost:8080). Después de cada integración, repite el comando para construir la nueva versión con la API y PostgreSQL locales. Si reportas un fallo, adjunta el resultado de `git rev-parse --short HEAD` y los pasos para reproducirlo.

En Windows, si Docker no encuentra `docker-credential-desktop`, ejecuta el comando en una terminal que tenga en el PATH la carpeta `resources/bin` de tu instalación de Docker Desktop.

## Arranque rápido

```sh
docker compose up --build phaser-dev telemetry-backend
docker compose run --build --rm ci-test-runner
```

Abre [el juego en desarrollo](http://localhost:5173). `docker-compose up phaser-dev` también inicia el cliente si tu instalación usa el comando antiguo. Para jugar Historia o Survivor en local sin conexión a la clasificación basta con el cliente.

Con Node.js 22.12 o superior puedes trabajar con `npm ci`, `npm run dev` y `npm run test:coverage`. La comprobación completa incluye `npm run lint`, `npm run build` y `npm run build:backend`. El reporte queda en `coverage/index.html`. Usa `npm run preview` para jugar la compilación en [el visor local](http://127.0.0.1:4173).

```sh
docker compose --profile production up --build -d phaser-prod
```

Abre [la compilación de producción](http://localhost:8080). Para publicar en Internet, sirve la interfaz y `/api` bajo el mismo origen HTTPS y configura `POSTGRES_PASSWORD` con un secreto administrado. La clasificación se comparte entre clientes del mismo despliegue. Los puntos de control de Historia se guardan localmente y las estadísticas de pruebas se envían si el jugador activa esa opción.

Consulta [la configuración del remoto y las protecciones](docs/github.md) y [la verificación de la entrega](docs/verification.md).

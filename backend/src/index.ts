import pg from 'pg';
import { createApi, migrate } from './api.js';

const port = Number(process.env.PORT ?? '3000');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 4000,
  max: 10,
});
pool.on('error', (error) => {
  console.error(error.message);
});
const app = createApi(pool);
app.addHook('onClose', async () => pool.end());

try {
  await migrate(pool);
  await app.listen({ host: '0.0.0.0', port });
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.once(signal, () => {
      void app.close().catch(() => {
        process.exitCode = 1;
      });
    });
  }
} catch (error) {
  console.error(error);
  await app.close();
  process.exitCode = 1;
}

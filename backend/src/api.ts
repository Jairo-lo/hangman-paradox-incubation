import Fastify from 'fastify';
import rateLimit from '@fastify/rate-limit';
import type { Pool } from 'pg';

const resultProperties = {
  mode: { type: 'string', enum: ['story', 'survivor'] },
  level: { type: 'integer', minimum: 1, maximum: 3 },
  outcome: { type: 'string', enum: ['complete', 'captured', 'timeout', 'life', 'shooter'] },
  seconds: { type: 'number', minimum: 0, maximum: 86400 },
  score: { type: 'integer', minimum: -10000000, maximum: 100000000 },
  victims: { type: 'integer', minimum: 0, maximum: 100000 },
  wave: { type: 'integer', minimum: 1, maximum: 2401 },
};
interface Result {
  mode: string;
  level: number;
  outcome: string;
  seconds: number;
  score: number;
  victims: number;
  wave: number;
}
interface Ranking {
  name: string;
  score: number;
  seconds: number;
  victims: number;
  wave: number;
}

const resultSchema = {
  type: 'object',
  additionalProperties: false,
  required: Object.keys(resultProperties),
  properties: resultProperties,
};
const scoreProperties = {
  id: {
    type: 'string',
    pattern: '^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$',
  },
  name: { type: 'string', minLength: 2, maxLength: 24, pattern: '^[\\p{L}\\p{N}_ -]+$' },
  score: resultProperties.score,
  seconds: resultProperties.seconds,
  victims: resultProperties.victims,
  wave: resultProperties.wave,
};
const scoreSchema = {
  type: 'object',
  additionalProperties: false,
  required: Object.keys(scoreProperties),
  properties: scoreProperties,
};

export async function migrate(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS survivor_scores (
      id uuid PRIMARY KEY, name varchar(24) NOT NULL, score integer NOT NULL,
      seconds double precision NOT NULL, victims integer NOT NULL, wave integer NOT NULL
    );
    CREATE INDEX IF NOT EXISTS survivor_scores_order
      ON survivor_scores (score DESC, seconds DESC, victims, id);
    CREATE TABLE IF NOT EXISTS play_results (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, mode text NOT NULL,
      level smallint NOT NULL, outcome text NOT NULL, seconds double precision NOT NULL,
      score integer NOT NULL, victims integer NOT NULL, wave integer NOT NULL
    );
  `);
}

export function createApi(pool: Pool) {
  const app = Fastify({
    logger: false,
    bodyLimit: 8192,
    ajv: { customOptions: { removeAdditional: false, coerceTypes: false } },
  });
  void app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
  app.get('/api/health', async (_request, reply) => {
    try {
      await pool.query('SELECT 1');
      return { status: 'ok' };
    } catch {
      return reply.code(503).send({ status: 'unavailable' });
    }
  });
  app.get('/api/leaderboard', async () => {
    const { rows } = await pool.query<Ranking>(
      'SELECT name, score, seconds, victims, wave FROM survivor_scores ORDER BY score DESC, seconds DESC, victims, id LIMIT 20',
    );
    return { scores: rows };
  });
  app.post<{ Body: Ranking & { id: string } }>(
    '/api/leaderboard',
    { schema: { body: scoreSchema } },
    async ({ body }, reply) => {
      const { id, name, score, seconds, victims, wave } = body;
      if (name.trim().length < 2 || wave !== Math.floor(seconds / 36) + 1) {
        return reply.code(400).send({ error: 'invalid_run' });
      }
      const normalizedName = name.trim();
      const result = await pool.query(
        'INSERT INTO survivor_scores (id, name, score, seconds, victims, wave) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING',
        [id, normalizedName, score, seconds, victims, wave],
      );
      if (result.rowCount) return reply.code(201).send({ accepted: true });

      const { rows } = await pool.query<Ranking>(
        'SELECT name, score, seconds, victims, wave FROM survivor_scores WHERE id = $1',
        [id],
      );
      const existing = rows.at(0);
      if (
        existing?.name !== normalizedName ||
        existing.score !== score ||
        existing.seconds !== seconds ||
        existing.victims !== victims ||
        existing.wave !== wave
      ) {
        return reply.code(409).send({ error: 'score_id_conflict' });
      }
      return reply.code(200).send({ accepted: true });
    },
  );
  app.post<{ Body: Result }>(
    '/api/telemetry',
    { schema: { body: resultSchema } },
    async ({ body }, reply) => {
      const { mode, level, outcome, seconds, score, victims, wave } = body;
      await pool.query(
        'INSERT INTO play_results (mode, level, outcome, seconds, score, victims, wave) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [mode, level, outcome, seconds, score, victims, wave],
      );
      return reply.code(204).send();
    },
  );
  return app;
}

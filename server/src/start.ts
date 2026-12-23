import { createApp } from './app.ts';
import { connect } from './db.ts';

const db = connect(process.env.DATABASE_URL);
const app = await createApp(db, true);
db.on('error', (error) => app.log.error({ code: (error as { code?: string }).code }, 'Idle database connection failed'));
app.addHook('onClose', async () => db.end());
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close());
}

try {
  await app.listen({ host: process.env.API_HOST ?? '127.0.0.1', port: Number(process.env.API_PORT ?? 3001) });
} catch (error) {
  app.log.error(error);
  await app.close();
  process.exitCode = 1;
}

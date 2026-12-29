import { app } from './app';
import { config } from './config';
import { getDatabase } from './database';
import { removeExpiredSessions } from './services/session.services';

async function main(): Promise<void> {
  await getDatabase();
  await removeExpiredSessions();
  app.listen(config.PORT, () => {
    console.log(`Servidor disponível em http://localhost:${config.PORT}`);
    console.log(`Ambiente: ${config.NODE_ENV}`);
  });
}

main().catch((error: unknown) => {
  console.error('Falha ao iniciar a aplicação:', error);
  process.exit(1);
});

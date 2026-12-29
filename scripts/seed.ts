import fs from 'node:fs';
import path from 'node:path';
import { createUser } from '../src/services/user.services';
import { getDatabase } from '../src/database';

async function seed(): Promise<void> {
  const filename = path.resolve(process.cwd(), 'initial-users.json');
  if (!fs.existsSync(filename)) {
    console.error('Arquivo initial-users.json não encontrado. Copie initial-users.example.json e altere as credenciais.');
    process.exitCode = 1;
    return;
  }
  const users = JSON.parse(fs.readFileSync(filename, 'utf8')) as Array<{
    name: string; email: string; username: string; password: string;
  }>;
  await getDatabase();
  for (const user of users) {
    try {
      await createUser(user);
      console.log(`Usuário criado: ${user.username}`);
    } catch (error) {
      if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
        console.log(`Ignorado (já existe): ${user.username}`);
      } else throw error;
    }
  }
  console.log('Carga inicial concluída. Remova o arquivo com senhas em texto puro após o uso.');
}

seed().catch((error: unknown) => { console.error(error); process.exitCode = 1; });

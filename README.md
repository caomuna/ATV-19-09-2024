# AuthLab — Autenticação segura com Node.js, TypeScript e JWT

Aplicação web acadêmica que demonstra cadastro, login, autenticação por JWT, sessões revogáveis, persistência em SQLite e proteção de credenciais. O frontend é servido pelo próprio Express e utiliza cookies `HttpOnly`, sem guardar o token em `localStorage`.

> **Objetivo:** demonstrar conceitos de autenticação e boas práticas de desenvolvimento. Antes de usar em produção, faça uma revisão de segurança adequada ao contexto, configure HTTPS, segredos e políticas operacionais.

## Funcionalidades

- Cadastro de usuários com validação de dados.
- Login com comparação de senha usando bcrypt.
- JWT assinado com algoritmo HS256 e prazo de validade.
- Cookie de autenticação `HttpOnly`, `SameSite=Strict` e `Secure` em produção.
- Sessões persistidas no SQLite e revogadas no logout.
- Endpoint de perfil protegido (`GET /api/auth/me`).
- Listagem de usuários protegida (`GET /api/users`), sem hashes de senha.
- Limitação de requisições nas rotas de autenticação.
- Cabeçalhos HTTP de segurança com Helmet.
- Interface responsiva em português.
- Testes automatizados de API e fluxo de autenticação.

## Tecnologias

- Node.js 20+
- TypeScript
- Express 4
- SQLite (`sqlite` + `sqlite3`)
- JSON Web Token (`jsonwebtoken`)
- bcryptjs
- Zod, Helmet, cookie-parser e express-rate-limit
- Node Test Runner e Supertest

## Requisitos

- Node.js 20 ou superior
- npm

Confira as versões:

```bash
node --version
npm --version
```

## Instalação

```bash
git clone https://github.com/caomuna/ATV-19-09-2024.git
cd ATV-19-09-2024
npm install
```

Copie `.env.example` para `.env` e configure as variáveis:

```bash
# Linux / macOS
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Gere um segredo aleatório com pelo menos 32 caracteres. Exemplo usando Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Cole o valor em `JWT_SECRET` no arquivo `.env`. Não publique o `.env` no GitHub.

## Executar em desenvolvimento

```bash
npm run dev
```

Acesse <http://localhost:4000>.

## Compilar e executar

```bash
npm run build
npm start
```

## Criar um usuário

A forma recomendada é usar a tela **Criar conta** na aplicação. Também é possível usar a API:

```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Pessoa Exemplo",
  "email": "pessoa@example.com",
  "username": "pessoa",
  "password": "SenhaForte123"
}
```

A senha precisa ter ao menos 8 caracteres, uma letra e um número. O backend armazena somente o hash bcrypt.

### Carga inicial opcional

Para criar usuários a partir de um arquivo local:

1. Copie `initial-users.example.json` para `initial-users.json`.
2. Altere os dados e use senhas fortes.
3. Execute `npm run seed`.
4. Apague o arquivo local após o uso.

O arquivo `initial-users.json` é ignorado pelo Git. A carga inicial converte as senhas em hashes bcrypt.

## Rotas da API

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/api/health` | Público | Verifica se a API está ativa |
| `POST` | `/api/auth/register` | Público | Cria uma conta |
| `POST` | `/api/auth/login` | Público | Autentica e cria sessão |
| `GET` | `/api/auth/me` | Autenticado | Retorna o usuário da sessão |
| `POST` | `/api/auth/logout` | Autenticado | Revoga a sessão atual |
| `GET` | `/api/users` | Autenticado | Lista dados básicos dos usuários |

O login define o cookie `auth_token`. O navegador o envia automaticamente nas chamadas same-origin. O cookie não é acessível por JavaScript (`HttpOnly`).

### Exemplo com cURL

Cadastro:

```bash
curl -i -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Pessoa Exemplo","email":"pessoa@example.com","username":"pessoa","password":"SenhaForte123"}'
```

Login e gravação do cookie:

```bash
curl -i -c cookies.txt -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"pessoa","password":"SenhaForte123"}'
```

Consultar perfil:

```bash
curl -i -b cookies.txt http://localhost:4000/api/auth/me
```

Logout:

```bash
curl -i -b cookies.txt -X POST http://localhost:4000/api/auth/logout
```

## Testes e qualidade

```bash
npm test        # compila e executa os testes automatizados
npm run build   # gera JavaScript em dist/
npm run typecheck
```

Os testes cobrem health check, validação de cadastro, armazenamento de hash, login, rota protegida, logout e credenciais inválidas.

## Estrutura do projeto

```text
.
├── public/
│   ├── app.js
│   ├── index.html
│   └── main.css
├── scripts/
│   └── seed.ts
├── src/
│   ├── middleware/
│   │   └── auth.middleware.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   └── user.routes.ts
│   ├── services/
│   │   ├── session.services.ts
│   │   └── user.services.ts
│   ├── tests/
│   │   └── auth.test.ts
│   ├── app.ts
│   ├── config.ts
│   ├── database.ts
│   ├── index.ts
│   └── types.ts
├── .env.example
├── .gitignore
├── initial-users.example.json
├── package-lock.json
├── package.json
└── tsconfig.json
```

## Decisões de segurança

- Senhas são armazenadas como hashes bcrypt, nunca em texto puro.
- O JWT é enviado em cookie `HttpOnly`, reduzindo a exposição direta do token a scripts do navegador.
- `SameSite=Strict` ajuda a reduzir o risco de CSRF; mantenha a aplicação same-origin e avalie proteção CSRF adicional se a arquitetura mudar.
- Em produção, o cookie é `Secure` e a aplicação deve operar atrás de HTTPS.
- O middleware valida assinatura, expiração, usuário e existência da sessão no banco.
- O logout remove a sessão no servidor, tornando o token revogado inutilizável mesmo antes de expirar.
- Respostas públicas nunca incluem hash de senha.
- As entradas são validadas com Zod e o corpo JSON tem limite de tamanho.
- Helmet define cabeçalhos HTTP de segurança e o rate limiter reduz tentativas automatizadas.

## Limitações conhecidas e próximos passos

- A listagem de usuários está disponível a qualquer usuário autenticado para fins demonstrativos. Em um sistema real, ela deve ser restrita a perfis administrativos ou removida.
- Para múltiplas instâncias de servidor, o rate limiting deve usar um armazenamento compartilhado.
- Um sistema de produção pode exigir recuperação de senha, verificação de e-mail, MFA, auditoria, política de retenção e proteção CSRF com token explícito.
- O segredo JWT, HTTPS, backups e permissões do arquivo SQLite devem ser gerenciados pelo ambiente de implantação.

## Licença

MIT. Consulte o arquivo `LICENSE`.

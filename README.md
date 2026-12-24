# Heart2Heart

Projeto pessoal para criar cartões digitais com imagem, título, data e mensagem. O criador entra com Google; o destinatário abre o cartão público sem precisar de conta. O compartilhamento por QR code faz parte do escopo, mas a ação atual no dashboard ainda abre o link do cartão.

## Funcionalidades

- Login com Google e sessão em cookie.
- Criação de cartões com imagem enviada ao Cloudinary.
- Listagem e remoção lógica dos cartões do usuário.
- Link público para visualizar cada cartão sem login.
- QR code para compartilhar os cartões: ainda precisa ser implementado.

## Arquitetura

Aplicação Nuxt 4 em um único repositório:

- `app/`: páginas, layouts e componentes Vue.
- `server/routes/auth/`: início do OAuth Google e logout.
- `server/api/cards/`: criação, listagem, leitura pública e remoção de cartões.
- `server/models/`: modelos Mongoose de usuários e cartões.
- `server/utils/`: conexão MongoDB, geração de identificadores e URLs públicas.

### Fluxos principais

1. **Login:** `/auth/google` autentica com o Google, cria a sessão e redireciona para `/dashboard`.
2. **Criação:** o navegador envia a imagem diretamente ao Cloudinary; depois, `POST /api/cards/create` valida os dados e grava o cartão. O usuário é criado no banco quando cria o primeiro cartão.
3. **Compartilhamento:** cada cartão tem um identificador público e uma URL `/card/:publicId`. A página pública não exige login.
4. **Remoção:** `DELETE /api/cards/:id` verifica a sessão e a propriedade do cartão, e faz uma exclusão lógica.

### API

| Rota | Sessão | Função |
|---|---|---|
| `POST /api/cards/create` | Sim | Valida e cria um cartão e, se necessário, o usuário |
| `GET /api/cards/mycard` | Sim | Lista os cartões ativos, incluindo a data escolhida e `createdAt` |
| `GET /api/cards/:publicId` | Não | Retorna imagem, título, data e mensagem do cartão ativo |
| `DELETE /api/cards/:id` | Sim, proprietário | Desativa o cartão |

Os títulos são limitados a 100 caracteres e as mensagens a 5.000. `date` é a data escolhida pelo usuário; `createdAt` registra automaticamente quando o cartão foi criado. O cartão também guarda o identificador público, a URL da imagem, o conteúdo e o estado de exclusão; o usuário é identificado pelo ID do Google.

## Stack

Nuxt 4, Vue 3, TypeScript, MongoDB/Mongoose, `nuxt-auth-utils`, OAuth Google e Cloudinary.

## Requisitos

- Node.js 22.21.x, 24.11+ ou 26+
- MongoDB
- Credenciais OAuth do Google
- Conta Cloudinary

## Configuração e execução local

1. Clone o repositório e entre na pasta:

   ```sh
   git clone https://github.com/fernandonline/heart2heart.git
   cd heart2heart
   ```

2. Instale as dependências:

   ```sh
   npm install
   ```

3. Crie `.env` na raiz:

   ```env
   NUXT_APP_SECRET=
   MONGODB_URI=
   NUXT_OAUTH_GOOGLE_CLIENT_ID=
   NUXT_OAUTH_GOOGLE_CLIENT_SECRET=
   CLOUDINARY_CLOUD_NAME=
   CLOUDINARY_UPLOAD_PRESET=
   NUXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

   Gere um valor aleatório de pelo menos 32 caracteres para `NUXT_APP_SECRET`. Configure também as variáveis privadas no ambiente de produção; não versione valores reais.

4. Configure `http://localhost:3000/auth/google` como URI de callback do OAuth Google.
5. Inicie o Nuxt:

   ```sh
   npm run dev
   ```

Abra `http://localhost:3000`. Para validar o build, execute `npm run build`.

`NUXT_PUBLIC_SITE_URL` define a origem dos links públicos dos cartões. Em produção, configure-a com a URL HTTPS do site. Nunca coloque credenciais privadas ou valores reais de `.env` no Git.

# ReGeo — Contexto Completo do Backend

> Snapshot fiel do backend, escrito a partir da leitura do código real em
> 2026-10-18 (branch base: `master`, em `8dc763d`). Serve de base para o
> artigo/PFC, complementando o dossiê do frontend (`ReGeo-frontend/docs/
> contexto-sistema.md`). Onde algo é gotcha/limitação, está marcado.

---

## 1. Visão geral e responsabilidades

API REST que serve o PWA ReGeo (frontend em repositório separado). Responsável por:
- CRUD de **registros** de rede de água (válvulas), com localização **geoespacial**;
- **Consulta por proximidade** (registros perto de uma coordenada);
- **Upload e associação de fotos** (Supabase Storage);
- **Autenticação** dos usuários (via Supabase Auth) e **autorização** por papel;
- **Histórico de edições** por registro (auditoria);
- **Sincronização em lote** de registros criados offline (idempotente);
- **Gestão de usuários** (admin) e **auto-cadastro** de técnicos.

---

## 2. Stack

| Item | Tecnologia |
|---|---|
| Framework | NestJS 10 (TypeScript), arquitetura modular |
| ORM | TypeORM 0.3 |
| Banco | PostgreSQL + **PostGIS** (Supabase) |
| Auth | Supabase Auth (valida JWT Bearer) |
| Storage | Supabase Storage (bucket `record-photos`) |
| Docs da API | Swagger (`/api/v1` + UI em `/api/docs`) |
| Deploy | Render (free tier) |

---

## 3. Bootstrap e configuração global (`src/main.ts`)

- **Prefixo global:** `api/v1` (todas as rotas abaixo são relativas a ele).
- **ValidationPipe global:** `whitelist: true`, `transform: true`,
  `forbidNonWhitelisted: true` → o corpo precisa declarar exatamente os campos do
  DTO; campos extras são **rejeitados** (relevante para o rollout frontend↔backend).
- **Filtro de exceções global** (`HttpExceptionFilter`): envelopa toda resposta de
  erro em `{ statusCode, timestamp, path, message }` e loga 5xx. O frontend propaga
  esse `message`.
- **CORS:** origem por env `ALLOWED_ORIGINS` (lista separada por vírgula; `*` se
  ausente). Métodos GET/POST/PUT/PATCH/DELETE/OPTIONS; headers Content-Type e
  Authorization.
- **Swagger** em `api/docs` (bearer auth).
- **Porta:** `PORT` (padrão 3000).

---

## 4. Autenticação e autorização

### 4.1 `SupabaseAuthGuard` (global, `APP_GUARD`)
Protege **todas** as rotas por padrão. Para cada request:
1. Se a rota tem `@Public()`, libera.
2. Exige header `Authorization: Bearer <jwt>`.
3. Valida o token via **`supabase.auth.getUser(token)`** (round-trip ao Supabase).
4. Busca o `role` em `profiles` e anexa `request.user = { ...user, role }` (default
   `technician`).
5. Na **primeira vez por processo** para cada usuário (Set em memória
   `syncedUserIds`), chama `AuthService.syncUserProfile` (upsert idempotente na
   tabela `users`).

> ⚠️ **Gotcha de desempenho:** o passo 3 é uma chamada de rede **a cada request**
> (Render→Supabase). Validar a assinatura do JWT localmente removeria esse hop.

### 4.2 `@Public()` — rotas sem auth
Decorator com metadata lido pelo guard. Única rota pública hoje: `GET /health` e
`POST /auth/signup`.

### 4.3 `@Roles('admin')` + `RolesGuard`
Aplicados por rota (ou no controller inteiro, como no `AdminController`). Lê a
metadata `@Roles` e compara com `request.user.role`; 403 se não bater.

### 4.4 `@CurrentUser()`
Decorator de parâmetro que extrai `request.user` injetado pelo guard.

### 4.5 Cliente Supabase admin (`getSupabaseAdmin`)
Singleton lazy com **service role key** (bypassa RLS), `autoRefreshToken: false`,
`persistSession: false`. Usado pelo guard, auth, admin e fotos.

---

## 5. Módulos e endpoints (fiel)

Todos sob o prefixo `/api/v1`. "Auth" = requer Bearer (guard global); "Admin" =
requer `role=admin`.

| Módulo | Método + rota | Acesso | Função |
|---|---|---|---|
| Health | `GET /health` | **Público** | Keep-alive/uptime (sem banco) |
| Auth | `POST /auth/signup` | **Público** | Auto-cadastro de técnico |
| Auth | `GET /auth/me` | Auth | Perfil (sincroniza users) |
| Auth | `PATCH /auth/me` | Auth | Atualiza o próprio nome |
| Records | `POST /records` | Auth | Cria registro |
| Records | `GET /records/all` | **Admin** | Todos os registros |
| Records | `GET /records/nearby` | Auth | Registros próximos (geoespacial) |
| Records | `GET /records/:id` | Auth | Detalhe (com fotos + histórico) |
| Records | `PUT /records/:id` | Auth (autor ou admin) | Atualiza |
| Records | `DELETE /records/:id` | Auth (autor ou admin) | Remove |
| Photos | `GET /records/:recordId/photos` | Auth | Lista fotos |
| Photos | `POST /records/:recordId/photos` | Auth | Upload (multipart) |
| Photos | `DELETE /records/:recordId/photos/:photoId` | **Admin** | Remove foto |
| History | `GET /records/:recordId/history` | Auth | Histórico de edições |
| Sync | `POST /sync/batch` | Auth | Sincroniza lote offline (idempotente) |
| Admin | `GET /admin/users` | **Admin** | Lista usuários |
| Admin | `POST /admin/users` | **Admin** | Cria usuário |
| Admin | `PATCH /admin/users/:id` | **Admin** | Atualiza nome/matrícula/role |
| Admin | `PATCH /admin/users/:id/reactivate` | **Admin** | Reativa |
| Admin | `DELETE /admin/users/:id` | **Admin** | Desativa (soft-delete + ban) |

---

## 6. Modelo de dados (entidades TypeORM)

### `records` (`RecordEntity`)
- `id` uuid (PK).
- **`location`**: `geography(Point, 4326)` (PostGIS), **com índice GIST**; nullable
  false. Armazenada/consultada via SQL (ver seção 7).
- `diameter_mm` decimal(5,2) nullable.
- `type` enum `ValveType` (gate, butterfly, ball, check, other).
- `material` enum `PipeMaterial` (pvc, pvc_defofo, pvc_pba, ferro_fundido, amianto, pead).
- `observations` text; `address` text (logradouro); **`bairro`** text.
- `access_condition` enum (accessible, obstructed).
- `opening_status` enum (fully_open, fully_closed, partially_open).
- `turns_open` decimal(5,2) nullable.
- **`acts_as_discharge`** boolean nullable (fechada: descarga vs manutenção).
- **`local_id`** varchar **único** nullable (dedup do sync offline).
- `author_id` FK → users (nullable false); `photos`/`history` (cascade); timestamps.

### `users` (`UserEntity`)
- `id` uuid (PK, = id do Supabase Auth).
- `name` (255); `email` único (255); **`matricula`** (30) único-parcial nullable;
  `active` boolean (default true); timestamps.
- Papel (`role`) **não** fica aqui — fica em `profiles` (Supabase). Ver seção 10.

### `photos` (`PhotoEntity`)
- `id` uuid; `record_id` FK (onDelete CASCADE); `storage_path`; `public_url`;
  `order` (default 0); `created_at`.

### `history` (`HistoryEntity`)
- `id` uuid; `record_id` FK (CASCADE); `author_id` FK; `action` enum
  (created, updated, photo_added, photo_removed); `changes` jsonb; `created_at`.

### Migrations (`src/database/migrations/`, em ordem)
InitialSchema → EnableRLS → AddAddressToRecords →
AddAccessConditionAndOpeningStatus → AddPvcMaterialTypes → AddMatriculaToUsers →
AddActsAsDischargeToRecords → AddBairroToRecords.

> ⚠️ **Gotcha de migração:** o schema de produção é aplicado **via Supabase**
> (`apply_migration`), **não** pelo `migration:run` do TypeORM no deploy
> (`synchronize: false`). A tabela `migrations` do TypeORM fica inconsistente. As
> migrations servem para versionamento; o DDL em prod é aplicado à parte.

### Config do banco (`database.config.ts`)
`type: postgres`; host/porta/credenciais por env `DB_*`; `ssl.rejectUnauthorized:
false`; **`extra.statement_cache_size: 0`** (compatível com o pooler/pgbouncer do
Supabase); `synchronize: false`.

---

## 7. Consultas geoespaciais (PostGIS)

- **Criação** (`RecordsService.create`): grava `location` como GeoJSON
  `{ type:'Point', coordinates:[lng,lat] }` via `repository.create`.
- **Proximidade** (`findNearby`): SQL cru com
  `ST_DWithin(location::geography, ST_MakePoint(lng,lat)::geography, raioMetros)` e
  ordena por `ST_Distance(...)` (metros). Também traz `location_wkt` (`ST_AsText`),
  `author_name`/`author_matricula` (join) e `photo_url` (subquery da 1ª foto por
  `order`). Raio padrão 500 m; máx 50000 m (`NearbyRecordsDto`).
- **Todos** (`findAll`, admin): mesmo shape, sem filtro espacial, ordenado por
  `created_at DESC`.
- **Detalhe** (`findOneDetail`): `ST_AsGeoJSON(location)` + `json_agg` de fotos e de
  histórico (com autor e matrícula; `created_at` emitido com sufixo `Z`).
- **Update** da localização: SQL cru
  `ST_SetSRID(ST_MakePoint(lng,lat),4326)::geography` — evita o TypeORM reconverter o
  WKB. Campos não-espaciais via `repository.update` (patch parcial).

---

## 8. Sincronização offline em lote (`POST /sync/batch`)

- DTO `SyncBatchDto`: array de `CreateRecordDto`, **1 a 100** itens, validação
  aninhada.
- `SyncService.syncBatch`: para cada registro chama `RecordsService.create`.
  - **Idempotência:** `create` checa `local_id`; se já existe lança
    `ConflictException` (409). O sync então busca `findByLocalId` e devolve o **id do
    servidor** em `skipped` (para o cliente anexar fotos pendentes).
  - Outros erros → `failed` (com motivo).
- Retorno: `{ created[], skipped[], failed[] }`, cada item com `{ localId, id }`.
- O frontend envia `localId = uuid` (chave global única) para evitar colisão do
  contador local entre aparelhos. O upload das fotos é **separado** (seção 9), feito
  pelo cliente após o batch, usando o id do servidor retornado.

---

## 9. Fotos (Supabase Storage)

- `POST /records/:recordId/photos` (multipart, campo `file`, query `order`).
- Valida **mime** (jpeg/png/webp) e **tamanho** (≤ 10 MB).
- Caminho: `records/:recordId/<uuid>.<ext>` no bucket **`record-photos`**; upload com
  service role; `getPublicUrl` → salva `PhotoEntity` (public_url, order) e registra
  `history: photo_added`.
- `DELETE .../:photoId` (**admin**): remove do Storage + entidade + `history:
  photo_removed`.
- `GET` lista por `order ASC`.

> ⚠️ O bucket `record-photos` foi criado **manualmente** no Supabase (público, limite
> 10 MB) e **não é versionado** — recriar o projeto Supabase exige recriá-lo.

---

## 10. Usuários, papéis e auth

### Duas fontes por usuário
- **`profiles`** (tabela Supabase): `id`, **`role`** (`admin`|`technician`). Criada
  por **trigger** `on_auth_user_created` como `technician`. Promoção a admin:
  manual (ou via `AdminService` para novos). RLS: usuário lê só o próprio perfil.
- **`users`** (tabela da aplicação): `name`, `email`, `matricula`, `active`. É a
  identidade exibida (autor de registros/histórico via join `u.name`).

### Auto-cadastro (`POST /auth/signup`, público)
`SignupDto`: name, email (`@IsEmail`), password (≥8), **matricula** (`/^\d+$/`).
Checa matrícula única → `supabase.auth.admin.createUser({ email_confirm: true })`
(**não** envia verificação de e-mail) com `user_metadata{name,matricula}` → upsert em
`users`. Em corrida de matrícula, **deleta o usuário de Auth** para não deixar conta
órfã.

> ⚠️ **Limitação:** `email_confirm: true` marca o e-mail como confirmado **sem**
> provar posse. Qualquer e-mail válido e não usado cria conta ativa.

### Self-service (`/auth/me`)
`GET` sincroniza/retorna o perfil; `PATCH` atualiza o próprio nome (reflete no Auth
`user_metadata` e em `users`). Troca de senha é feita no **frontend** direto no
Supabase, sem backend.

### Gestão por admin (`/admin/*`, `AdminController` inteiro sob `@Roles('admin')`)
- `listUsers`: mescla `auth.admin.listUsers()` + `profiles.role` + `users`
  (name/matricula/active); retorna todos (inclusive inativos).
- `createUser`: matrícula única → cria no Auth (`email_confirm`) → se `admin`,
  atualiza `profiles.role` → upsert em `users` (reverte Auth em corrida).
- `updateUser`: nome e/ou matrícula (única) e/ou role — **não** permite trocar o
  próprio role (anti auto-rebaixamento).
- `deactivateUser`: **soft-delete** = ban no Auth (`876000h` ≈ 100 anos) +
  `active=false`; bloqueia auto-desativação; preserva registros/nome do autor.
- `reactivateUser`: `ban_duration: 'none'` + `active=true`.

---

## 11. Histórico / auditoria

`history` registra `created` (no create), `updated` (no update, com `changes.after`),
`photo_added` e `photo_removed`. Exposto em `GET /records/:recordId/history` e também
embutido no detalhe do registro (`findOneDetail`), com nome e matrícula do autor por
**join ao vivo** (renomear um usuário atualiza retroativamente o que aparece).

---

## 12. Deploy e infraestrutura

- **Banco/Auth/Storage:** Supabase (projeto ref `rfffqfnrebimyzrzdcdi`), PostGIS
  ativo.
- **Backend:** Render free tier — **dorme após ~15 min** (cold start ~30-50s),
  mitigado por pinger externo (cron-job.org) em `GET /api/v1/health`, 08h-18h.
- **Env vars:** `DB_*` (host/porta/user/senha/database), `SUPABASE_URL`,
  `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_ORIGINS`, `PORT`, `NODE_ENV`.
- **Build/start:** `npm install && npm run build` / `npm run start:prod`.
- CORS deve permitir o domínio do frontend (Vercel) via `ALLOWED_ORIGINS`.

---

## 13. Limitações / pendências conhecidas

1. **JWT validado por request** via `supabase.auth.getUser` (round-trip) — gargalo de
   latência; validação local da assinatura removeria o hop.
2. **Cold start do Render** (free tier) — mitigado, não eliminado.
3. **Migrações** aplicadas em prod via Supabase, tabela `migrations` do TypeORM
   desatualizada.
4. **E-mail não verificado** no signup (sem SMTP configurado).
5. **Bucket de Storage não versionado** (recriação manual se o projeto Supabase for
   recriado).

---

## 14. Relação com o frontend

- O frontend técnico cadastra offline (IndexedDB) e usa `POST /sync/batch` +
  `POST /records/:id/photos`. O admin (desde out/2026) também passou pela mesma fila
  offline no cliente — para o **backend**, continua sendo `sync/batch` + fotos (nada
  mudou no servidor).
- A codificação visual por **posição da válvula** (REG/DES/FEC/N-I) é derivada no
  **frontend** a partir de `opening_status` + `acts_as_discharge` (o backend só
  persiste os campos).
- Formato do `address`: registros novos gravam só o logradouro + `bairro` separado;
  legados têm `"logradouro, bairro"` no `address` (backfill do `bairro` feito por
  migração/Supabase).

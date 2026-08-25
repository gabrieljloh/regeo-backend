# Arquitetura Técnica — Backend (App de Registros de Rede de Água)

## 1. Visão Geral do Projeto

PWA de uso interno para técnicos de campo de uma empresa de saneamento cadastrarem registros de redes de água (válvulas de rua), anexando fotos e localização, mapeando todos os registros da cidade. Este repositório contém o backend, responsável pela API, persistência de dados geoespaciais e armazenamento de imagens. O frontend (PWA) é um repositório separado e consome esta API via REST.

## 2. Stack

- **Framework:** NestJS (TypeScript)
- **ORM:** TypeORM — preferível ao Prisma neste projeto por ter melhor suporte a extensões PostGIS e funções espaciais (ex: `ST_DWithin`, usada para buscar registros próximos de uma localização)
- **Banco de dados:** PostgreSQL + PostGIS, hospedado no Supabase
  - PostGIS pré-compilado, ativável direto no painel do Supabase
  - Suporte a funções espaciais (ST_Distance, ST_Within, etc.) e índices GIST para colunas de geometria/geografia
- **Storage de imagens:** Supabase Storage (substitui a necessidade de um S3 separado)
- **API:** REST

## 3. Responsabilidades do Backend

- CRUD de registros (ponto/localização, tipo, diâmetro, material, observações, fotos)
- Consulta geoespacial: retornar registros próximos a uma coordenada (para a tela inicial do app)
- Upload e associação de imagens aos registros
- Autenticação dos técnicos (pode usar Supabase Auth em vez de implementar do zero no NestJS)
- Histórico de edições por registro (autor, data)
- Endpoint de sincronização em lote — para quando o app mobile, após ficar offline, envia vários registros cadastrados localmente de uma vez

## 4. Modelo de Dados (alto nível)

- **Usuário** (técnico): id, nome, credenciais (via Supabase Auth)
- **Registro**: id, localização (geography/point via PostGIS), tipo, diâmetro, material, observações, autor, criado_em, atualizado_em
- **Foto**: id, registro_id, url (Supabase Storage), ordem
- **Histórico**: id, registro_id, autor, ação, data

## 5. Considerações

- Índice espacial (GIST) na coluna de localização do registro para performance nas buscas de proximidade
- Endpoints devem ser tolerantes a envios em lote/duplicados, já que o frontend pode reenviar registros cadastrados offline
- Validar região/token de acesso — app de uso interno, não público

# IFast
Acesse em: https://ifast-rides.tech/

Site web *mobile-first* de caronas para alunos e servidores do IFNMG. Nele é possível **pedir** e **ofertar** caronas.

## Stack

| Camada | Tecnologias |
| :-- | :-- |
| Front-end | React 19, Vite 8, TypeScript 6, Tailwind CSS 4, React Router, React Hook Form + Zod, Axios, TanStack Query, Zustand |
| Back-end | Java 17, Spring Boot 4.1, Spring Data JPA/Hibernate, Spring Security, JWT, Google OAuth |
| Banco de dados | MySQL 8 |
| Autenticação | E-mail/senha e Google OAuth |

## Estrutura do repositório

```
IFast/
├── frontend/   # Aplicação React (Vite)
├── backend/    # API REST (Spring Boot)
└── tests/      # Coleção de testes da API para o Insomnia (testes_v1.yaml)
```

Consulte a [documentação da API](./backend/API.md) para ver endpoints, entradas, retornos e status HTTP.

## Pré-requisitos

- [Node.js](https://nodejs.org/) 20+ e npm
- [JDK](https://adoptium.net/) 17+ (o projeto está configurado para Java 17)
- [MySQL](https://dev.mysql.com/downloads/) 8
- Um **Client ID do Google OAuth** (veja a seção [Google OAuth](#google-oauth))
- [Insomnia](https://insomnia.rest/download) 11+ (opcional, só para rodar os testes automatizados da API)

## Como rodar

Suba primeiro o banco e o back-end, depois o front-end.

### 1. Banco de dados

Crie o schema no MySQL:

```sql
CREATE DATABASE ifast_db;
```

> As tabelas são criadas automaticamente pelo Hibernate ao iniciar a API.

### 2. Back-end

```bash
cd backend
```

1. Crie o arquivo `.env` com base no modelo abaixo.
```dotenv
DB_URL=jdbc:mysql://localhost:3306/ifast_db
DB_USERNAME=
DB_PASSWORD=
GOOGLE_CLIENT_ID=
JWT_SECRET=
ALLOWED_ORIGINS=http://localhost:5173
SHOW_SQL=false
```

2. Rode o back-end com o wrapper Maven:

```bash
./mvnw spring-boot:run
```

A API ficará disponível em `http://localhost:8080`.

| Variável | Descrição |
| :-- | :-- |
| `DB_URL` | URL JDBC de conexão com o MySQL |
| `DB_USERNAME` | Usuário do banco |
| `DB_PASSWORD` | Senha do banco |
| `GOOGLE_CLIENT_ID` | Client ID do Google OAuth (o mesmo usado no front) |
| `JWT_SECRET` | Chave secreta usada para assinar os tokens JWT. Use uma string longa e aleatória |
| `ALLOWED_ORIGINS` | Lista de origens autorizadas pelo CORS; separe múltiplas origens por vírgula |
| `SHOW_SQL` | Opcional; define se o Hibernate exibirá SQL no log (`true` ou `false`, padrão `false`) |

### 3. Front-end

```bash
cd frontend
npm install
```

1. Crie o arquivo `.env` com base no modelo abaixo.
```dotenv
VITE_API_URL=http://localhost:8080
VITE_GOOGLE_CLIENT_ID=
```

2. Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

O front ficará disponível em `http://localhost:5173`.

| Variável | Descrição |
| :-- | :-- |
| `VITE_API_URL` | URL base da API do back-end |
| `VITE_GOOGLE_CLIENT_ID` | Client ID do Google OAuth (o mesmo usado no back) |

## Google OAuth

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto.
2. Em **APIs e serviços → Credenciais**, crie um **ID do cliente OAuth** do tipo *Aplicativo da Web*.
3. Em **Origens JavaScript autorizadas**, adicione `http://localhost:5173`.
4. Copie o Client ID gerado para `VITE_GOOGLE_CLIENT_ID` (front) e `GOOGLE_CLIENT_ID` (back).

## Testes da API

A API tem uma coleção de testes para o [Insomnia](https://insomnia.rest/), em [`tests/testes_v1.yaml`](./tests/testes_v1.yaml). Ela contém 107 requisições organizadas em 9 suítes:

| Suíte | Requisições |
| :-- | --: |
| Autenticação | 8 |
| Usuários | 6 |
| Veículos | 9 |
| Ofertas de carona | 21 |
| Solicitações de carona | 14 |
| Reservas | 24 |
| Notificações | 9 |
| Dashboard | 7 |
| Segurança | 9 |

Os testes cobrem respostas de sucesso e de erro (`401`, `403`, `409` e `422`, entre outras) e verificam os campos retornados. As requisições são encadeadas: o token vem do login e os IDs vêm das requisições de criação, então não é preciso copiar nada à mão.

### Como rodar os testes

1. Suba o banco e o back-end (veja [Como rodar](#como-rodar)). A API deve estar em `http://localhost:8080`.
2. Crie um usuário administrador: cadastre uma conta com e-mail `@ifnmg.edu.br` e altere o papel dela no banco:

   ```sql
   UPDATE `user` SET role = 'ADMIN' WHERE email = 'admin@ifnmg.edu.br';
   ```

3. No Insomnia, importe o arquivo `tests/testes_v1.yaml` (*Import*).
4. Em **Base Environment**, ajuste as variáveis:

   | Variável | Descrição |
   | :-- | :-- |
   | `base_url` | URL da API (padrão `http://localhost:8080`) |
   | `ride_date` | Data usada nas caronas de teste, no formato `YYYY-MM-DD`. Deve estar entre hoje e 7 dias à frente; atualize quando passar |
   | `admin_email` e `admin_password` | Credenciais do usuário `ADMIN` criado no passo 2 |
   | `driver_*` e `passenger_*` | E-mail e senha das contas de teste do motorista e do passageiro (criadas pela suíte de Autenticação) |

5. Execute as suítes na ordem listada acima e confira se todos os testes passaram. Elas dependem umas das outras: as de reservas, por exemplo, usam as ofertas criadas na suíte de Ofertas de carona.

> **Atenção:** os testes criam dados reais (usuários, veículos, ofertas, solicitações e reservas). Rode-os em um banco de testes, e não no de desenvolvimento ou produção.

### Limitações conhecidas

- A suíte de Autenticação cadastra os usuários de teste. Em execuções seguintes, o cadastro retorna `409` ou `422` porque eles já existem, e o teste aceita esse resultado.
- A conclusão de ofertas só é testada antes do horário de saída (retorna `422`), porque a API não permite concluir uma carona que ainda não aconteceu.
- Se a placa usada em "Criar veículo" (`ABC1D23`) for única no banco, essa requisição falha na segunda execução; troque a placa nesse caso.

## Convenções

- Nomenclatura do código em **inglês**.
- Textos da interface em **português**.

## Equipe

Ana Clara e Pedro Inácio

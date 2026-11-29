# Commerce API + AI assistant

```
backend/   Node.js Express API on the Commerce PostgreSQL database (port 3000)
ai/        Python LangGraph agent on Ollama that calls the backend API (port 8000)
```

## Backend — `backend/`

Express API on top of the Commerce PostgreSQL database (read-only queries).

Database access uses Sequelize models in `backend/models/` (`Product`, `ProductVariant`) that map the
existing `products` and `product_variants` tables. The schema belongs to the main commerce app,
so the models are never synced. Set `SQL_LOG=true` to print the SQL that Sequelize runs.

### Setup

1. Install Node.js.
2. `cd backend` and install dependencies with `npm install`.
3. Copy `backend/.env.example` to `backend/.env` and set the database connection values.
4. From `backend/`, run `npm run dev` (auto-restarts with nodemon) or `npm start`.

The server listens on `PORT` (default `3000`). It uses `COMMERCE_READ_HOST` when set,
otherwise `COMMERCE_HOST`. If the database requires TLS, set `COMMERCE_SSL=true`.

Do not commit `.env`; it is excluded by `.gitignore`.

### Routes

#### `GET /health`

Checks the database connection.

#### `GET /products/search`

Searches products by title, product code and slug, and by variant SKU, barcode and barcode_2.
Each result includes the product's variants (deleted variants are left out).

| Parameter | Default  | Notes                                          |
|-----------|----------|------------------------------------------------|
| `q`       | required | At least 2 characters, case-insensitive        |
| `status`  | `active` | `active`, `inactive`, `archive` or `all`       |
| `limit`   | `20`     | 1–100                                          |
| `offset`  | `0`      | For pagination                                 |

Exact SKU / barcode / product code matches are listed first, then titles that start with `q`,
then other matches.

Example: `GET /products/search?q=polo&limit=10`

```json
{ "query": "polo", "status": "active", "total": 167, "limit": 10, "offset": 0, "results": [ ... ] }
```

## AI server (LangGraph + Ollama) — `ai/`

A FastAPI server running a LangGraph agent on a local Ollama model. The agent calls
`GET /products/search` on the Node API as a tool.

```
agent (Ollama) ──tool call?──► tools (search_products → Node API) ──► agent ──► reply
```

### Setup

1. Pull a tool-capable model: `ollama pull qwen2.5:7b`
2. Install packages: `pip install -r ai/requirements.txt`
3. Optionally copy `ai/.env.example` to `ai/.env` to change the model or URLs.

### Run

Start the backend first (`cd backend; npm run dev`), then in another terminal:

```
cd ai
uvicorn server:app --reload --port 8000
```

### `POST /chat`

```json
{ "message": "Do you have polo shirts?", "thread_id": "optional-id" }
```

Response:

```json
{ "thread_id": "…", "reply": "…", "tool_calls": [{ "name": "search_products", "args": { "query": "polo" } }] }
```

Send the same `thread_id` again to continue a conversation. History is kept in memory and
is lost when the server restarts.

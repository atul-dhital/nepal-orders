# Nepal Orders

[![Integration test](https://github.com/atul-dhital/nepal-orders/actions/workflows/orders.yml/badge.svg)](https://github.com/atul-dhital/nepal-orders/actions/workflows/orders.yml)

A local SaaS example for two fictional shops. A cashier saves an order, the network drops, and they click Save again. How can the server recognize the retry without confusing it with an order from a different shop?

## Six requests, one order

The [integration test](test.py) sends six concurrent requests for tea at NPR 125.00, then reuses the same ID under a second shop. These are reproducible test expectations for fictional shops.

| Action | Expected HTTP result | What it checks |
| --- | --- | --- |
| Patan saves the same order six times | One 201 and five 200 responses | Retry safety |
| Patan changes the price without changing the ID | 409 | The original order survives |
| Banepa looks up Patan’s ID after a cached read | 404 | Tenant separation |
| Banepa uses that ID for coffee | 201 | IDs are scoped to a shop |
| A reader tries to save | 403 | Role enforcement |

[Read the C# write path](api/OrderStore.cs) · [Review the CI runs](https://github.com/atul-dhital/nepal-orders/actions/workflows/orders.yml)

## Run locally

With Docker Compose, Python 3 and OpenSSL installed, run the following in Bash. Skip the first two lines if you already have the repository open.

```sh
git clone https://github.com/atul-dhital/nepal-orders.git
cd nepal-orders
export DEMO_PASSWORD="$(openssl rand -hex 24)"
docker compose up -d --build
python3 test.py
```

Open [the order desk](http://localhost:3000) and switch between English and नेपाली. See [OpenAPI JSON](http://localhost:5080/openapi/v1.json) for the API contract.

1. Save an order as Patan. Expect **201** on the first save and **200** on a retry.
2. Change the amount and save again with the same ID. **409** means the first order is unchanged.
3. Switch to Banepa and look up that ID. Expect **404**. Save a different order with the same ID in Banepa.
4. Switch to the Patan reader. Look up the original order. Saving as that reader returns **403**.

Use **New ID** for a separate purchase. Run `docker compose down -v` to remove the local stack and its demo data.

## Architecture

```mermaid
flowchart LR
  A[Next.js / React] -->|Same-origin proxy| B[ASP.NET Core API]
  B -->|JWT tenant and role| C[OrderStore]
  C -->|Insert or read| D[(PostgreSQL)]
  C -->|Tenant-scoped reads| E[(Redis)]
```

[Program.cs](api/Program.cs) validates the token and applies the writer policy. [OrderStore.cs](api/OrderStore.cs) takes the tenant from the authenticated principal. The client supplies a request UUID and an integer amount in paisa.

| orders | Type | Rule |
| --- | --- | --- |
| tenant | text | Composite primary key, part 1 |
| request_id | uuid | Composite primary key, part 2 |
| item | text | Required, up to 100 characters |
| paisa | bigint | Positive, up to 1 billion |

The database resolves concurrent inserts. A duplicate with an identical payload returns the saved result. A conflicting payload is rejected. Orders are immutable, so reads can safely use a two-minute cache keyed by both tenant and ID. Writes always go to PostgreSQL.

[Integration tests](test.py) exercise the running containers, including a six-request race, API authorization, cross-tenant reads after cache warmup, and the web proxy.

## Scope

Local demonstration only. Development mode lets anyone select a fictional identity, signing keys rotate at startup, and the browser retains the request ID only until reload. Use fictional data. A hosted service would need a real identity provider, persistent retry state, managed credentials, database migrations and operational monitoring. No money moves through this example.


Originally developed as [a portfolio example](https://github.com/atul-dhital/atul-dhital/tree/76e2b97351538f15692bbad06b848d0696292ce3/examples/nepal-saas). This repository is the standalone version.

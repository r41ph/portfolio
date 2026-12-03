# Deploying to the VPS (Dokploy)

The site runs on a VPS managed by [Dokploy](https://docs.dokploy.com), which builds the images from this repo and routes traffic through its Traefik (HTTPS via Let's Encrypt).

| Service | Dokploy type | Domain | Container port |
|---|---|---|---|
| `web` | Application, Dockerfile `frontend/Dockerfile` | `ralph.es` | 80 |
| `api` | Application, Dockerfile `backend/Dockerfile` | `api.ralph.es` | 3000 |
| `db` | Database → MongoDB | none | 27017 (internal only) |

Both Dockerfiles build from the **repo root** (npm workspaces share one lockfile).

## 1. Database
- Create a MongoDB database in the project.
- User: a custom name (not `mongo`/`admin`). Password: `openssl rand -hex 24` (hex avoids characters that break the URI).
- Leave **External Port** empty — the database must not be reachable from the internet.
- Note the **Internal Connection URL**.

## 2. API application
- Source: the GitHub repo and branch to deploy.
- Build type: **Dockerfile**. Docker file: `backend/Dockerfile`. Docker context path: `.`
- Environment:
  ```
  MONGODB_URI=mongodb://<user>:<password>@<internal-host>:27017/portfolio?authSource=admin
  JWT_KEY=<long random string>
  UNSPLASH_ACCESS_KEY=<optional; without it the 404 page shows no image>
  ```
  The `/portfolio` database name in the URI is required — without it the driver uses `test`.
  `NODE_ENV=production` is set by the image.
- Domain: `api.ralph.es`, path `/`, container port `3000`, HTTPS on, certificate Let's Encrypt.

## 3. Web application
- Same source. Build type **Dockerfile**, Docker file `frontend/Dockerfile`, context `.`
- No environment variables (nothing secret belongs in the frontend build).
- Domain: `ralph.es`, path `/`, container port `80`, HTTPS on, Let's Encrypt.
- Serves the SPA at `/` and Storybook at `/storybook/`.

## 4. Copy data from the old database (one-off)
Run on the VPS. The `mongo` image already contains `mongodump`/`mongorestore`, so use the Dokploy db container itself.

```sh
DB=$(docker ps --format '{{.Names}}' | grep -i <db service name>)
# Old database must allow the VPS IP in its network access list while you do this.
docker exec -it $DB mongodump --uri '<old connection string>' --db portfolio --out /tmp/dump
docker exec -it $DB mongorestore -u <user> -p '<password>' --authenticationDatabase admin /tmp/dump
docker exec $DB rm -rf /tmp/dump
```
Prefix those lines with a space so the passwords stay out of shell history (`HISTCONTROL=ignorespace`, Ubuntu default).

## 5. DNS (at the domain registrar)
- `A` record `ralph.es` → VPS IP, and `A` record `api.ralph.es` → VPS IP. Remove old records pointing to the previous host.
- Dokploy obtains certificates once DNS resolves to the VPS; allow a few minutes.

## 6. Check, then retire the old hosting
- `https://ralph.es`, a deep link (e.g. `/work`) refreshed, `https://ralph.es/storybook/`, `https://api.ralph.es/data/works`, login to `/dashboard`.
- Then shut down the old API host and delete the old database.

## Redeploying
Push to the deployed branch and click **Deploy** in Dokploy (or enable auto-deploy on push).

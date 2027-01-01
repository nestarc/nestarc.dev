# Maintain the customer API keys example

The source lives in `examples/api-keys-quick-start/`. Its public download is
`public/examples/api-keys-0.4.0.zip`. Keep the source, lockfile, blog commands,
and archive synchronized.

```sh
python3 scripts/api-keys-example/package.py
python3 scripts/api-keys-example/package.py --check
bash scripts/api-keys-example/verify.sh
npm run docs:check
```

The verifier uses the site's Node.js version, npm, Python 3, unzip and
Docker by default. It unpacks the exact download into a temporary directory, installs the
locked registry dependencies with strict peer checks, applies migrations, and
runs the HTTP assertions against a disposable PostgreSQL 15 container. It uses
an automatically assigned loopback port and removes its container and temporary
files on exit. To use a new native cluster instead, set `EXAMPLE_POSTGRES=native`
and put `initdb`, `pg_ctl` and `createdb` on PATH. No production credentials
or databases are needed. See [local checks](../../README.md#local-checks).

The archive is deterministic and excludes local secrets, installed dependencies,
generated Prisma clients, and compiled output. The example workflow verifies it
when the source, archive, article, or maintenance scripts change.

The Prisma 7.10.1 CLI and configuration dependencies use scoped overrides for
`mysql2` and `effect`. Recheck both when updating Prisma.

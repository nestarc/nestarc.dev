# Maintain the downloadable audit-log example

Source: `examples/audit-log-quick-start`. Download: `public/examples/audit-log-0.9.1.zip`.

After editing source, run from the site root:

```sh
python3 scripts/audit-log-example/package.py
python3 scripts/audit-log-example/package.py --check
bash scripts/audit-log-example/verify.sh
```

Packaging is deterministic and excludes local environment, dependencies, generated
Prisma clients and compiled output. The check also verifies the package and lockfile
pin the published registry package to 0.9.1.

Verification uses Docker by default, Python 3, `unzip`, Node.js 22.23.4+ within 22.x or 24.22.1+ within 24.x, and registry
access. It extracts the exact archive outside the repository, installs from the lock
with strict peers, starts its own PostgreSQL 16 container on an ephemeral loopback
port, and creates a random isolated schema. It checks NestJS 12 route declarations in
strict NodeNext mode and compares PostgreSQL timestamps in UTC and Asia/Seoul.
It also runs setup, manual, HTTP, policy and product-quality checks against 0.9.1.
The product-quality check retains its 0.8.0 contract baseline. The cleanup trap
removes only its own container and directory. To use a new native cluster
instead, set `EXAMPLE_POSTGRES=native` and put `initdb`, `pg_ctl` and `createdb`
on PATH. See [local checks](../../README.md#local-checks).

The current example uses NestJS 12.8.0 and Prisma 7.10.1. Its Prisma CLI and
configuration dependencies use scoped overrides for `mysql2` and `effect`.
Recheck both when updating Prisma. Earlier Audit Log downloads are historical
snapshots. Direct new installations to the current archive above.

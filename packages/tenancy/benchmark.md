---
description: "Compare @nestarc/tenancy 0.16.6 with hand-written Prisma RLS transactions for a primary-key lookup and a tenant list, with timings and reproduction steps."
---

# Benchmark

How much latency does the Prisma extension add to a query that already uses PostgreSQL RLS? The 0.16.6 release benchmark measures a primary-key lookup and a tenant list. In each case, the manual Prisma transaction and the extension use the same application role, pool, transaction-local `set_config()`, and query.

## Comparison

| Prisma read | Manual mean | Extension mean | Mean difference | Manual p95 | Extension p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `findUnique`, one row | 2.161 ms | 2.183 ms | +0.022 ms (+1.01%) | 3.275 ms | 3.355 ms |
| `findMany`, 402 rows | 2.691 ms | 2.840 ms | +0.149 ms (+5.55%) | 4.084 ms | 4.601 ms |

Across four runs, the mean difference for the single-row lookup ranged from −0.021 to +0.059 ms. The extension took 0.122–0.208 ms longer for the list in every run. These figures cover warm, sequential reads. HTTP handlers, writes, and concurrent workloads require separate measurements. [Release results and raw timing samples](https://github.com/nestarc/nestjs-tenancy/tree/v0.16.6/benchmarks/results/0.16.6)

## Methodology

The December 8 measurements used a local 0.16.6 release candidate based on `c6283f5` with uncommitted changes. All four reports record the same source hashes. Node.js 24.22.1 and Prisma 7.10.1 ran on an Apple M1 Pro, with PostgreSQL 16.15 in Docker over loopback. The fixture held 1,005 users across three tenants.

Each of four fresh Node processes warmed up both paths with 50 reads apiece, then alternated their order for 500 timed reads per path with one query in flight. The timer included database round trips and fetching the rows into Prisma. Each mean and nearest-rank p95 uses all 2,000 timed reads for that path. The runner also measured admin queries that bypass RLS. The table compares only transactions run as the restricted application role.

## Reproduce and retain evidence

From the source checkout at tag `v0.16.6`, run `npm ci`. Set `DATABASE_URL` and `APP_DATABASE_URL` to the admin and restricted application roles on the same **disposable** PostgreSQL database. Each run drops and recreates its fixture tables. The tagged procedure includes commands to start an isolated container. [Benchmark setup](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.6/benchmarks/README.md#reproduce-the-four-runs)

```bash
(
  set -e
  results_dir=$(mktemp -d)
  echo "Saving reports to $results_dir"
  for run in 1 2 3 4; do
    npm run bench -- --allow-fixture-reset --output "$results_dir/run-$run.json" \
      --warmup 50 --iterations 500
  done
)
```

Keep the four JSON reports with their source hashes, runtime and database versions, row counts, and raw timing samples. Each output file must be new. An earlier run from September used a different single-row query (`findFirst`) and recorded its results separately. [Historical run](https://github.com/nestarc/nestjs-tenancy/blob/v0.16.1/benchmarks/results/2026-09-10-documentation-remediation.json)

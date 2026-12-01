# nestarc.dev

Official website and documentation for @nestarc — open-source NestJS reliability building blocks for multi-tenant SaaS backends

## Public content boundary

This repository contains public website content, API references, and runnable examples.
Keep SEO performance exports and analysis, internal handover notes, and provisional
commercial proposals in the separate private working repository. Do not copy them into
this checkout. Excluding a file from VitePress or the sitemap does not make GitHub source
private.

`npm run public:validate` rejects known private paths and Markdown links to those records,
including force-added files and ignored copies inside `public/`. VitePress also excludes
known private document names from page generation. The check runs in `docs:check` and
`docs:build`, so both CI and the hosting build enforce the publication boundary. API
validation applies the same policy to staged output before replacing the checked-in reference.

Data-subject generation publishes only its API modules, signatures, provenance, and a
small navigation README linking to maintained public guides. It does not copy the
upstream README or linked planning attachments, and unexpected output fails generation.
Review new public entry points before updating the allowed output files.

Removing current files does not remove previously published commits or upstream release
copies. Git history cleanup is a separate operation.

## Package metadata

[`data/package-catalog.mjs`](./data/package-catalog.mjs) is the source of truth for package names, repositories, versions, support and API status, navigation groups, adoption stages, and catalog copy. Update the catalog and generated API reference in the same change:

```bash
npm ci
npm run catalog:releases
npm run api:generate
npm run docs:check
```

`catalog:releases` compares the pinned catalog versions with npm's `latest` dist-tags without changing generation inputs. `docs:check` validates the catalog schema and repository routes, verifies generated API provenance and local links, builds the site, and checks the rendered output.

Inbox 0.2.0 uses a **Generated** API reference after verification of its npm SLSA provenance
against the immutable release source. It includes the root runtime API and the new
`@nestarc/inbox/testing` entry point. SQL schema v2 is unchanged from 0.1.0. Generation
links to the maintained usage and testing guides without copying upstream docs and
benchmark reports into the API tree. The initial 0.1.0 reference was curated because that
publication had neither `gitHead` nor SLSA provenance.

RAG 0.1.0 also uses a curated API reference because its npm release metadata lacks
both a `gitHead` and a SLSA attestation. Check the exported declarations in the
published tarball when updating the [RAG reference](./api/rag/index.md).

Generated module navigation and the RBAC API-key integration introduction are maintained in
[`data/api-navigation.mjs`](./data/api-navigation.mjs). The generation pipeline applies this
context with `scripts/enrich-api-navigation.mjs`, preserving release-generated signatures and
source links. Update the navigation map when a release adds or removes an entry point; an
unmapped module fails generation instead of silently losing its usage guidance.

## Audit-log 0.9 adoption examples

The audit-log API is generated from the published 0.9.0 tag. Generation keeps the release
signatures and links to the maintained site guides instead of copying the package README and
its linked examples into the API tree. The guides cover managed manual transactions, event
validation, diagnostics, and SQL Server history queries alongside PostgreSQL automatic tracking.
Version 0.9.0 adds optional [atomic Outbox delivery](./packages/audit-log/atomic-outbox.md)
for PostgreSQL, using the same managed transaction for business, audit, and delivery rows.

The downloadable example is maintained in `examples/audit-log-quick-start/` and pins the npm
0.9.0 package. Keep its archive and lockfile synchronized when updating the quickstart.
Audit-log 0.9.0 requires Node.js `^22.23.4 || ^24.22.1`. The combined lifecycle recipe uses
tenancy 0.16.4, audit-log 0.8.0, and soft-delete 0.7.6. Upgrade soft-delete to 0.7.6 before
adding audit-log 0.8.0; earlier soft-delete releases exclude it from their peer range.
Soft-delete 0.7.6 does not declare audit-log 0.9.0 support; keep that lifecycle tuple pinned
to 0.8.0 instead of bypassing peer validation.

The soft-delete 0.7.6 API is generated from its immutable published tag. Its candidate
workflow verifies the latest composition on Node.js 22.23.4/24.22.1 and Prisma 6.19.3/7.10.1,
including strict peer installation, PostgreSQL RLS isolation, and transaction rollback.
Standalone soft-delete and the earlier supported companion ranges remain unchanged.

## Customer API keys adoption example

The customer API keys article is backed by `examples/api-keys-quick-start/`, using
the published `@nestarc/api-keys` 0.4.0 package. Its downloadable archive includes
the application, PostgreSQL migrations, dependency lockfile, and HTTP smoke checks
for tenant-scoped reports, authorization failures, key revocation, and rotation.

Run `python3 scripts/api-keys-example/package.py` after source changes and
`bash scripts/api-keys-example/verify.sh` to test the exact archive in an isolated
database. The dedicated example workflow runs the same verification. See
[`scripts/api-keys-example/README.md`](./scripts/api-keys-example/README.md).

## Live SEO validation

```bash
npm ci --ignore-scripts
npm run docs:validate:live
```

The live check requests every sitemap URL without following redirects and checks its HTML
content type, absolute self-canonical, robots meta tags and `X-Robots-Tag`, title, H1, and absence
of the VitePress 404 template. Requests and body reads have a 15-second timeout. Site-level
checks cover the sitemap dates, discovery files, missing-page behavior, and metadata samples.
The weekly workflow runs the same command. These checks identify technical indexing obstacles;
Google's selected canonical and actual index status still require Search Console URL inspection.
Fetch combines repeated response headers, so a bare `noindex` or `none` after another crawler's
scope is reported as ambiguous. Repeat the crawler name on restrictive directives intended
only for that crawler.

## Tenancy documentation corrections

Keep `packages/tenancy/`, its agent guide, `public/llms.txt`, and the package repository's README/JSDoc aligned. Source examples linked from `main` can be newer than the published release; publish their source before deploying links to new paths, and state the applicable package version.

Generate the tenancy 0.16.5 API from the catalog's immutable published tag to include the corrected JWT extractor and transaction helper documentation. Run generation on Node.js `^22.23.4 || ^24.22.1` to satisfy the release's engine requirement. The `.generated.json` file records the exact package version, tag, and commit used by TypeDoc.

```bash
# Regenerate tenancy only after its npm version and immutable tag are public:
npm run api:generate -- tenancy
npm run docs:check
```

For tenancy, the generated README is a short navigation page linking to the immutable source README and the maintained usage guides. TypeDoc does not copy the full consumer documentation into `_media`; API signatures and their source links are generated from the release itself. The documentation contract tests run in `docs:check` and the existing build workflow.

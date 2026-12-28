# nestarc.dev

Official website and documentation for Nestarc. Use `@nestarc/actions` to run AI agent actions safely in NestJS or choose independent open-source packages for a multi-tenant SaaS backend.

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

After building, run `npm exec -- playwright install chromium` once and `npm run test:browser` to check both homepages' SaaS links before and after Vue mounts, along with the Console offer tests. These tests serve the local build and intercept network requests.

[Actions 0.2.0](./packages/actions/index.md) publishes npm SLSA provenance.
Run `npm run api:generate -- actions` to verify the registry signature, package digest
and tagged commit before generating the [core and PostgreSQL API](./api/actions/modules.md).
The [approval guide](./packages/actions/approval.md) covers the optional
`bindApproval` helper and migration 003. Existing policies can keep using migration 001 alone.

Inbox 0.2.0 uses a **Generated** API reference after verification of its npm SLSA provenance
against the immutable release source. It includes the root runtime API and the new
`@nestarc/inbox/testing` entry point. SQL schema v2 is unchanged from 0.1.0. Generation
links to the maintained usage and testing guides without copying upstream docs and
benchmark reports into the API tree. The initial 0.1.0 reference was curated because that
publication had neither `gitHead` nor SLSA provenance.

Starting with 0.1.1, the [RAG reference](./api/rag/index.md) is generated from
the release tag after verifying npm's SLSA provenance. Run `npm run api:generate -- rag`
to refresh the signatures and source links for the single public entry point.
The [installation guide](./packages/rag/installation.md) covers PostgreSQL upgrades
and indexing retries.

Generated module navigation, the RAG overview, and the RBAC API-key integration introduction are maintained in
[`data/api-navigation.mjs`](./data/api-navigation.mjs). The generation pipeline applies this
context with `scripts/enrich-api-navigation.mjs`, preserving release-generated signatures and
source links. Update the navigation map when a release adds or removes an entry point; an
unmapped module fails generation instead of silently losing its usage guidance.

## Audit-log 0.9 adoption examples

The audit-log API is generated from the published 0.9.1 tag. Generation keeps the release
signatures and links to the maintained site guides instead of copying the package README and
its linked examples into the API tree. The guides cover managed manual transactions, event
validation, diagnostics, and SQL Server history queries alongside PostgreSQL automatic tracking.
Version 0.9.0 adds optional [atomic Outbox delivery](./packages/audit-log/atomic-outbox.md)
for PostgreSQL, using the same managed transaction for business, audit, and delivery rows.

The downloadable example is maintained in `examples/audit-log-quick-start/` and pins the npm
0.9.1 package. Keep its archive and lockfile synchronized when updating the quickstart.
Audit-log 0.9.1 requires Node.js `^22.23.4 || ^24.22.1`. The combined lifecycle recipe uses
tenancy 0.16.4, audit-log 0.8.0, and soft-delete 0.7.6. Upgrade soft-delete to 0.7.6 before
adding audit-log 0.8.0; earlier soft-delete releases exclude it from their peer range.
Soft-delete 0.7.6 does not declare audit-log 0.9.x support; keep that lifecycle tuple pinned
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
The check also verifies all 20 English and Korean redirects for Console installation,
pricing and v1 policies, with and without trailing slashes. Each must return a single 301
to its exact Console URL. The 10 destinations must return 200 with matching HTML language,
`Content-Language`, self-canonical URL and, for policies, the original v1 policy identifier.
Requests send `DNT: 1` so pricing checks stay out of visit counts.
The weekly workflow runs the same command. These checks identify technical indexing obstacles;
Google's selected canonical and actual index status still require Search Console URL inspection.
Fetch combines repeated response headers, so a bare `noindex` or `none` after another crawler's
scope is reported as ambiguous. Repeat the crawler name on restrictive directives intended
only for that crawler.

## Tenancy decision guide

Edit [the bilingual source](./data/adoption/tenancy.json) and the reviewed npm
snapshot in `data/adoption/releases/`. Recheck the support policy, API commit,
reverse peer requirements and the actual test combinations for each new version.
Keep the earlier version's JSON available for applications pinned to it.

`npm run adoption:render` writes the decision and [standalone doctor](./guide/prisma-rls-check.md)
guides in English and Korean, the versioned JSON and the downloadable inventory.
Keep the [doctor guide template](./scripts/doctor-guide.mjs) and sample aligned
with the published CLI and the package's `adoption/doctor.json`. The offline
`npm run adoption:check` gate in `catalog:validate` rejects stale files. Run
`npm run adoption:release` separately with network access to compare the exact
npm artifact, metadata, latest tag and reverse peer ranges before release.
Update the versioned links in `public/llms.txt` and the Tenancy agent guide
together and run `npm run docs:check`.

After a build, `npm run adoption:search` replays English and Korean queries
against VitePress's actual indexes. Its results count matching sections in the
first 16 hits. Match the VitePress client and the local boost configuration
when upgrading search. Track npm and external web placement separately after release.

## Tenancy documentation corrections

Keep `packages/tenancy/`, its agent guide, `public/llms.txt`, and the package repository's README/JSDoc aligned. Source examples linked from `main` can be newer than the published release; publish their source before deploying links to new paths, and state the applicable package version.

Generate the Tenancy 0.18.0 API from the catalog's immutable published tag. Check that the [migration guide](./packages/tenancy/migration.md#upgrade-to-0-17-0) covers the removed Prisma option and that the reference includes the public telemetry types. Keep older versions in examples whose optional peers exclude 0.18.0. Run generation on Node.js `^22.23.4 || ^24.22.1`. The `.generated.json` file records the exact package version, tag, and commit used by TypeDoc.

```bash
# Regenerate tenancy only after its npm version and immutable tag are public:
npm run api:generate -- tenancy
npm run docs:check
```

For tenancy, the generated README is a short navigation page linking to the immutable source README and the maintained usage guides. TypeDoc does not copy the full consumer documentation into `_media`; API signatures and their source links are generated from the release itself. The documentation contract tests run in `docs:check` and the existing build workflow.

## Outbox Console product page

The English and Korean product pages link to the Console landing page at the root of
`VITE_CONSOLE_ORIGIN` (default `https://console.nestarc.dev`). The secondary button opens
the sample demo. The landing, demo, installation and pricing links carry the visit
source and the page language.

To override the landing page at build time, set `VITE_CONSOLE_LANDING_URL` to a path
starting with `/` or a full URL on the same origin. An invalid or cross-origin URL
leaves the demo as the primary button.

The Console hosts installation at `/docs/` and pricing at `/pricing/`, with a `/ko`
prefix for Korean. Publish those pages before deploying the matching 301 rules in
`public/_redirects`. The redirects preserve old bookmarks to
`/products/outbox-console/docs/` and `/pricing/` in both languages.

Outbox Console also hosts the English and Korean v1 license terms, refund policy
and privacy notice. The old URLs permanently redirect to the same language and
version under `https://console.nestarc.dev/products/outbox-console/legal/v1/`
or `https://console.nestarc.dev/ko/products/outbox-console/legal/v1/`.
Keep those redirects in place when a new version is published.

The six original Markdown files remain here for comparison with
`outbox-console/sales/policies/v1/site.sha256`. VitePress excludes the archives
from public pages, local search and the sitemap. Use `NESTARC_POLICY_PREVIEW=1`
only in an isolated review copy. Production offers require all three approved
Console v2 URLs. Moving v1 leaves online checkout paused.
General website terms, privacy and support notices remain on `nestarc.dev`.

### Coordinating a future policy release

1. Keep `publishedConsolePrivacyVersion` in [site validation](scripts/validate-site.mjs)
   at `v1` during review. Preparing or publishing a policy does not open checkout.
2. After approval, verify all six English and Korean policy pages on Console against
   the approved text with orders still paused. Check the current policy links on the
   landing, installation, pricing, checkout and portal pages in both languages.
3. In one change, update the Console privacy link and revision date in
   [privacy.md](privacy.md) and [ko/privacy.md](ko/privacy.md) along with the version
   in site validation. Run `npm run docs:check`. Leave the v1 originals, redirects and
   their monitoring in place. If the current policy changes back, revert all three files together.
4. Check both product pages with checkout paused. A valid production offer requires
   `available: true`, `sandbox: false`, USD 99 and all three exact v2 URLs. Only then
   should the price, tax and final total guidance, policy links and purchase link appear.
   Test that state with a mock offer before opening orders.

**정책 전환 순서** — 검토 중에는 일반 개인정보처리방침의 링크와 검증 버전을 v1으로 유지한다.
승인 후에도 주문을 중지한 채 Console 한·영 정책 6개의 본문과 주요 화면의 링크를 확인한다.
그다음 두 언어의 일반 개인정보처리방침에서 제품 정책 링크와 수정일을 갱신하고 검증 버전도
함께 바꾼 뒤 `npm run docs:check`를 실행한다. 기존 v1 원문과 리디렉션은 유지한다.
실제 주문을 열기 전에 모의 응답으로만 가격, 세금 안내, 정책 링크와 구매 버튼을 점검한다.

Keep the reviewed site revision in `consolePrivacyRevisions` alongside the current link version.
When only the direct Console v2 URLs are public, leave both site notices on v1.
Change both dates and links after the Console switches its current links. Roll them back together.
After a local build, run `npm exec -- playwright install chromium` once and `npm run test:offer`.
Chromium serves the built pages from disk and intercepts all requests, including purchase availability
and analytics. It never opens checkout.

Console에서 v2 주소만 먼저 공개할 때는 이 사이트의 두 링크를 v1으로 유지한다.
현행 정책이 바뀐 뒤에만 두 언어의 수정일, 링크와 검증기의 `consolePrivacyRevisions` 및 버전을
함께 갱신한다. 복귀할 때도 모두 되돌린다. 로컬 빌드 후 위 명령으로 두 언어의 구매 버튼을
검사한다. 모든 요청은 가로채며 운영 주문이나 조회 이벤트를 전송하지 않는다.

#### Privacy checks before publication · 게시 전 개인정보 점검

| Scope | English | 한국어 |
| --- | --- | --- |
| [Product page](.vitepress/theme/console-offer.mjs) | The browser checks offer availability and separately sends a page view with a source category. Both requests omit cookies and the referring URL. Verify that Console excludes DNT and GPC requests from counts. | 제품 소개 페이지는 구매 가능 여부를 조회하고 조회 이벤트와 유입 분류를 별도로 보낸다. 두 요청 모두 쿠키와 유입 URL을 제외한다. Console에서 DNT·GPC 요청을 집계에서 제외하는지 확인한다. |
| [Support cases](support-server/retention.js) | Web cases and confirmed email cases share the same rules. Files become eligible for deletion 90 days after closure and cases after 12 calendar months. Staff approval of a deletion request makes both eligible immediately. Case deletion removes the support purchase reference. The sales ledger is separate. | 웹 문의와 확인을 마친 이메일 문의는 종료 후 첨부파일 90일, 문의 12개월이 지나면 삭제 대상이 된다. 관리자가 삭제 요청을 승인하면 둘 다 즉시 대상이 된다. 문의 삭제 시 지원센터의 구매 참조값도 삭제한다. 판매 원장은 별도로 관리한다. |
| [Email-only cases](support-server/mail-worker.js) | STOP removes the delivery address and pending jobs. A case-specific verifier remains for deletion requests until [approval](migrations/0007_support_guest_deletion.sql) or case removal. | 이메일 전용 문의에서 STOP으로 수신을 거부하면 발송 주소와 대기 작업을 지운다. 삭제 요청을 위한 문의별 검증값은 삭제 승인 또는 문의 삭제 시까지 남는다. |
| [Operator inbox](support-server/mailbox-storage.js) | Case cleanup excludes this inbox. Confirm the retention period and exceptions separately. For approved removals, verify deletion of both the R2 original and D1 records including replies. | 별도 메일함은 문의 정리 대상에서 제외된다. 보관 기간과 예외를 따로 확정한다. 삭제 승인 건은 R2 원본과 답변을 포함한 D1 기록이 모두 삭제됐는지 확인한다. |

The [scheduled cleanup](support-server/retention-worker.js) defaults to a dry run. Check the
deployed mode and recent runs against the operator steps in both languages. Test an isolated
restore and reapply deletions, including pending R2 removals, before reopening access. Keep evidence private.

예약 정리 작업의 기본값은 모의 실행이다. 실제 설정과 최근 실행 기록을 두 언어에 안내된 운영자 절차와
대조한다. 격리 환경에서 복원을 시험하고 접근을 다시 허용하기 전에 이전에 삭제된 자료와 R2 삭제 대기 건을
다시 처리한다. 증빙은 비공개로 보관한다.

## Customer support

The English and Korean pages at `/support/` and `/ko/support/` share one private case inbox.
The customer signs in with GitHub and can open a case, search their own open and closed cases,
reply, attach a file, close a case or reopen it. Staff use the same screens with an all-cases
queue and an indicator for cases awaiting a reply. A visible inbox polls for counts once per minute. Open a case to acknowledge a reply.
The support role does not grant access to the separate commercial download portal.

The Pages handler at `functions/support-api/[[path]].js` serves only `/support-api/*`.
The public `/api/` package references stay static. GitHub login uses the
[OAuth web flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
with state and PKCE. Keep a dedicated OAuth app for each environment. No repository scope
is requested. GitHub access tokens are discarded after account lookup. An HTTP-only session
cookie expires after 12 hours. D1 holds its hash, account ID, login and expiry. Changing the
numeric administrator allowlist takes effect on the next authenticated request.

### Local preview

Use Node.js 22.13+ or 24. Create a development GitHub OAuth app with homepage
`http://127.0.0.1:8788` and callback `http://127.0.0.1:8788/support-api/callback`.
Set `SUPPORT_GITHUB_CLIENT_ID`, `SUPPORT_GITHUB_CLIENT_SECRET` and `SUPPORT_ADMIN_IDS`
in an ignored `.dev.vars` at the repository root. Keep secrets out of `VITE_*` values.
Administrator IDs are comma-separated numeric GitHub account IDs. An empty list grants
no administrator access. Do not run a public development server with local secrets.

```sh
npm ci
npm run support:test
npm run docs:build
npm run support:migrate:local
npm run support:preview
```

Open [local support](http://127.0.0.1:8788/support/). The two local commands use pinned
Wrangler and local D1 and R2 state under `.wrangler/`. VitePress preview on its own serves
static pages only. Run `npm run docs:check` to include the support tests in site validation.
The tests use in-memory SQLite, a file store fixture and simulated GitHub responses.
For an end-to-end check, submit a case with a redacted text attachment, reply using the
staff account in another browser profile, then check the customer can read the reply,
download the attachment and close and reopen the case. A different customer must not
see it in lists or be able to fetch the case or attachment by URL.

### Cloudflare Pages configuration

Keep the existing build output at `.vitepress/dist`. Use a Pages Functions compatibility
date of 2026-06-01 or newer. Configure [Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/)
separately for each environment and allow only its intended HTTPS origin.

| Name | Configuration |
| --- | --- |
| `SUPPORT_DB` | D1 database with the versioned SQL files in `migrations/` applied in order |
| `SUPPORT_FILES` | Dedicated private R2 bucket with public access disabled |
| `SUPPORT_GITHUB_CLIENT_ID` | GitHub OAuth app client ID |
| `SUPPORT_GITHUB_CLIENT_SECRET` | Encrypted Pages secret for the same app |
| `SUPPORT_ADMIN_IDS` | Server-side numeric GitHub account IDs for staff |
| `SUPPORT_ORIGIN` | The support API defaults to `https://nestarc.dev`. For preview sites and for purchase verification in every environment, set the exact site origin explicitly without a trailing slash. |

Register the same origin plus `/support-api/callback` as the OAuth callback.
Use a separate stable preview hostname and preview bindings for testing. Keep production
secrets out of untrusted preview builds. The file `wrangler.support.local.jsonc` is for
local migrations only. For a new remote database, run the SQL files once in order in
that database's D1 console, or use a private Wrangler configuration with the real database
ID and D1 migration tracking. Confirm the selected target before applying any migrations.
Check the signed-out session endpoint returns `{"user":null}` and the login flow succeeds
before opening support. Missing bindings or OAuth credentials cause a 503 response.

For a dedicated Pages staging project, use the stable project hostname. Build with
`VITE_CONSOLE_ORIGIN` pointing to the sandbox console. Set `X-Robots-Tag: noindex, nofollow`
on staging pages and keep these overrides out of the production build. Register a separate
[GitHub OAuth app](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)
with the staging origin as its homepage. Leave device flow disabled. Configure the project
bindings and encrypted client secret, then deploy the Functions and static site together.

Replace the example hostname below with the staging project origin. Run the first check
before configuring OAuth and the second after redeploying with the credentials.

```sh
npm run support:check:staging -- https://example.pages.dev --unconfigured
npm run support:check:staging -- https://example.pages.dev
```

These checks cover both locales, signed-out access, request origins, the OAuth redirect,
PKCE and cancellation. They need no credentials and do not follow redirects to GitHub.
Complete the separate customer and staff checks above to verify actual sign-in and storage.

### Support operations

Apply every numbered D1 migration, including the retention, inbox and purchase tables, before
deploying the Functions. Use separate, private storage and credentials for each environment.
The customer-facing [data notice](support/privacy.md) is also available in [Korean](ko/support/privacy.md).
Each message accepts one PNG, JPEG, UTF-8 TXT or LOG up to 5 MiB. Treat downloads as untrusted.
The server limits authenticated writes to 12 per account per minute. Customer quotas are 30 new
cases and 50 MiB of attachments per rolling 24 hours. R2 object keys contain opaque IDs.
The owner and staff can read the case. Only the owner can request deletion or cancel a pending
request. Staff approval locks the conversation until cleanup. The audit table stores action,
case ID, actor ID and time without message text or credentials.

Copy `wrangler.support-retention.example.jsonc` outside version control for each environment.
Give the worker a unique name and the same database and bucket as its corresponding Pages site.
Keep public routes and preview URLs disabled. Deploy with `SUPPORT_RETENTION_APPLY` set to
`"false"` to inspect aggregate counts without deleting anything. After verifying both target
resources and the retention policy, set it to `"true"` only where approved. The scheduled handler
runs daily at 03:17 UTC and purges expired sessions and stale write counters. For closed cases,
it detaches files after 90 days and removes the case after 12 calendar months. Reopening resets
the clock for retained content. Staff approval of a deletion request makes the entire case and
its files eligible immediately, regardless of case status or age.

Each run detaches up to 50 files, removes up to 50 cases with no remaining attachments and
processes up to 50 queued R2 deletions. A backlog or a failed run can delay removal. The job
retries failed R2 deletions by opaque key and cascades case deletion to audit and purchase rows.
Check queue length and schedule more frequent runs if a backlog develops. After a restore,
reconcile deleted data and outstanding file removals before exposing the restored database.

The staff-only `/support-api/health` checks D1, R2 and the optional sales connection.
Set `SUPPORT_RETENTION_START_MS` to the initial live cleanup rollout time in Unix milliseconds.
Check [retention health](support-server/health.js) alongside the deployed Worker mode,
the latest scheduled results, failures and the `support_file_deletions` backlog.
A dry run records no successful deletion run. `checks.retention` can be `null` even when
`healthy` is true. With the start time configured, a missing success after 36 hours
returns `false`. A success older than 36 hours also returns `false`. A recent success
can mask a later failure, so check the latest run and each unresolved object.
Keep query strings, OAuth codes and message contents out of logs.

**예약 정리 점검** — 배포된 Worker의 실제 모드와 최근 실행 결과·실패 기록,
`support_file_deletions` 대기 건수를 함께 확인한다. 모의 실행은 실제 정리 성공으로
기록되지 않는다. 관리자 상태 검사에서 `healthy`가 참이어도 `checks.retention`이
`null`이면 실행 여부는 미확인이다. 설정한 시작 시각부터 36시간이 지나도록 성공 기록이
없거나 마지막 성공 후 36시간이 지나면 `false`가 된다. 최근 성공 후 발생한 실패는
이 값에 바로 드러나지 않으므로 최신 실행 기록과 미처리 파일도 확인한다.

#### Private review and restore record · 비공개 검토 및 복원 기록

Copy the blank fields into a restricted record outside Git. Keep the minimum identifiers
needed for recovery. Exclude addresses, message text, keys and payment details.
For the separate operator inbox, the owner records when work actually ends. Reading or
replying does not establish resolution. Reopen the review if the matter resumes.
The proposed 12-month review period for this inbox remains unapproved. No expiry is enabled.

아래 빈 양식은 Git 외부의 접근이 제한된 곳에서 작성한다. 복원 대조에 필요한 최소 식별값만
남기고 이메일 주소·본문·키·결제 정보는 제외한다. 별도 메일함은 담당자가 실제 처리 완료일을
기록한다. 읽음이나 답변 시각으로 추정하지 않으며 추가 처리가 생기면 다시 검토한다.
별도 메일함의 처리 완료 후 12개월 검토안은 미승인 상태이며 자동 삭제 기한은 없다.

| Record / 기록 | English | 한국어 |
| --- | --- | --- |
| Scope / 대상 | Environment, case or inbox ID, attachment IDs, owner, resolution time (UTC) | 환경, 문의 또는 메일 ID, 첨부 ID, 담당자, 처리 완료 시각(UTC) |
| Review / 검토 | Decision, hold reason, next review, approver and approval time | 결정, 보류 사유, 재검토일, 승인자와 승인 시각 |
| Result / 결과 | Operator and time, D1 rows and replies remaining, R2 presence, retries and verification time | 실행자와 시각, D1 잔여 행·답변 수, R2 원본 유무, 재시도와 검증 시각 |
| Restore / 복원 | Snapshot reference, later holds or changes, replay outcome, verifier and release decision | 사본 참조값, 이후 보류·변경 내역, 재처리 결과, 확인자와 접근 재개 결정 |

1. Restore into isolation with access, mail delivery and schedules disabled. Compare the
   private completion record with current holds, subsequent changes and pending file removals.
   Replay only confirmed removals. The regular sweep can affect other eligible cases.
   Stop if the scope differs, a hold exists or evidence conflicts.
2. For approved cases check the D1 message, audit and purchase references, R2 files and retry queue.
   For the separate inbox use [reviewMailboxRemoval](support-server/mailbox-storage.js) privately
   with the known message ID before and after removal. Resolve queued, sending or uncertain replies
   first. Confirm the R2 original and D1 row are absent and the reply count is zero.
   A lookup error leaves verification pending. Check preserved records before restoring access.

1. 외부 접근·메일 발송·예약 작업을 끈 격리 환경에 복원한다. 비공개 삭제 완료 기록을
   최신 보류 내역, 이후 변경 사항, 파일 삭제 대기열과 대조한다. 확인된 건만 재처리한다.
   일반 일괄 정리는 다른 대상에도 영향을 줄 수 있다. 범위가 다르거나 보류·불일치가 있으면 중단한다.
2. 승인된 일반 문의는 D1 메시지·감사 기록·구매 참조와 R2 파일·재시도 대기열을 확인한다.
   별도 메일함은 확인된 메일 ID로 삭제 전후에 비공개 환경에서 `reviewMailboxRemoval`을 실행한다.
   대기·발송 중·결과 불명인 답변부터 확인한다. R2 원본과 D1 메일 행이 없고 답변이 0건인지 확인한다.
   조회 오류가 나면 검증을 보류한다. 보존 대상도 정상인지 확인한 뒤 접근을 재개한다.

Run the [local rehearsal](test/support-restore.test.mjs) with synthetic data only.
다음 시험은 가상 데이터와 로컬 저장소만 사용한다.

```sh
node --test test/support-restore.test.mjs
```

### Optional support by email

The Pages API and the separate email Worker share one D1 database per environment.
Apply migrations through `0008_support_mailbox.sql` before enabling these Pages and Worker builds. Existing web-only sites can keep email disabled.
Use [the Worker example](wrangler.support-mail.example.jsonc) in a private deployment
directory with the support sources and locked dependencies. Keep HTTP routes disabled. Bind private R2 as SUPPORT_FILES on the Worker when enabling the operator mailbox.

| Setting | Purpose |
| --- | --- |
| `SUPPORT_MAIL_ENABLED` | Omit to disable. `receive-only` allows staging intake without creating any delivery jobs. `true` enables confirmations and delivery. |
| `SUPPORT_MAIL_ADDRESS` | Exact route. Staging accepts only `support-test@nestarc.dev`. Production accepts only `support@nestarc.dev`. |
| `SUPPORT_ORIGIN` | Set the site's stable origin explicitly on both services. |
| `SUPPORT_MAIL_SECRET` | Independent random 32-byte secret represented by 64 lowercase hexadecimal digits. Store as an encrypted Worker secret and, for two-way mail, a Pages secret. |
| `SUPPORT_MAIL_TEST_TO` | Required encrypted secret in two-way staging. Restricts incoming From and outgoing To to one approved mailbox. Omit in production. |
| `SUPPORT_EMAIL` | Worker-only [send_email binding](https://developers.cloudflare.com/email-service/configuration/send-bindings/). In two-way staging set `allowed_destination_addresses` to the single approved address. For a reviewed production deployment restrict `allowed_sender_addresses` to the configured inbound addresses. |

In production, set `SUPPORT_MAILBOX_ENABLED=true` on both Pages and the Worker.
On Pages, designate a numeric `SUPPORT_MAILBOX_ADMIN_ID` who must also be in
`SUPPORT_ADMIN_IDS`. Route the six addresses support, contact, sales, billing,
privacy and security at nestarc.dev to the same Worker. Remove forwarding and
leave catch-all disabled. The operator can review pending support submissions
until confirmation or expiry. Eligible support messages use the case flow below.
Other mail, including attachments and automated notices, goes to a private inbox.
The original is encrypted under a separate R2 prefix (`mailbox/`). Metadata
and replies are encrypted in D1. Only the designated operator can access this
inbox or authorize a reply to the authenticated sender. Treat downloaded mail
as untrusted. There is no automatic purge for operational correspondence.
For an approved manual removal, delete the specific R2 object for the message
ID and remove its D1 mailbox row, which also removes the reply history.

Keep private addresses, credentials and deployment configuration out of Git.
Use independent secrets per environment. Changing the mail secret invalidates
confirmation links, reply routing and contact decryption. Plan re-encryption
or re-verification before rotation. Do not add email sending to Pages.

1. Deploy the Worker with the matching database and a minute schedule. Keep
   public HTTP routes, preview URLs and request logging off. Deploy Pages with
   matching secrets. Verify the signed-out session shows the support address
   without returning the configured test recipient.
2. In [Email Routing](https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/)
   point only the test address to the staging Worker. Keep other routes intact.
   Staging allows five total sending attempts, including retries. Neither deployments
   nor deleting a case reset this counter.
3. Send plain text without attachments, at most 256 KiB on the wire. The first
   [Cloudflare authentication result](https://developers.cloudflare.com/email-service/api/route-emails/email-handler/#authentication-results)
   must indicate a DMARC pass. Confirm a new inquiry with the explicit button
   within 24 hours. To link it to a customer account, sign in first, reopen the
   email link and select the option before confirming. Staff can find confirmed
   inquiries in the Email queue. Website customers may request email delivery
   using a ten-minute verification code with at most five attempts per code.
4. Review the text before emailing a reply. Only the new reply text is sent.
   An inquiry without a linked GitHub account requires an email reply and
   cannot receive files. After an opt-out, staff can close the inquiry but
   cannot reply. Linked cases still support files and website-only replies.
   For sensitive matters, use the secure website. Ask email-only customers to
   open an authenticated case before exchanging restricted information. Keep
   the subject when replying. A matching sender and opaque case tag are required.
   Replying with only `STOP` removes the contact and cancels pending deliveries.
   Approving case deletion also removes the contact.
5. For an unlinked email case the confirmation and replies use the same
   `[N-…]` reference. Customers enter this reference and the sender address
   on the support page to request a 15-minute single-use link. A separate
   confirmation POST submits or cancels the request. Only staff can approve it
   in the existing deletion queue. The same flow works on closed cases and
   after STOP, using a case-specific keyed verifier without resubscribing.
   Earlier confirmations may lack the reference. Use a staff reply subject in
   that case. A contact removed before this migration cannot be reconstructed.
6. A sent status means the [Cloudflare API](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/)
   accepted the message. Check actual delivery and bounce events in the Email
   Service activity log. Rate limits and service setup delays have bounded retries.
   Review unknown outcomes before resending. The scheduled handler cleans up expired
   intake, verification codes, deduplication identifiers and rate counters.

For rollback, route incoming mail to the approved fallback first. Stop the delivery
schedule before removing the sending binding. Disable the site flag and check pending
jobs before resuming. Production routing and additional inboxes are separate changes.

### Optional purchase verification

The customer generates a one-time code in the paid portal and enters it in an existing Outbox
case. A code lasts ten minutes and is distinct from a download key. Keep `SUPPORT_SALES_SECRET`
in encrypted server settings on both sides, with a dedicated random value per environment.
Explicitly set `SUPPORT_ORIGIN` even on production and set `SUPPORT_SALES_ORIGIN` to the
matching sales site. Purchase verification requires both origins and the secret. Without
this configuration, customers can still request help. Never put a secret in
the URL, source tree, public build variables or case text.

Only an opaque purchase reference is stored with the case. On each read the sales server
checks the current entitlement and the support period. Only staff see a transaction ID.
An unavailable sales server leaves the thread usable and displays an unverified status.
Test paid, expired, revoked and reused codes in isolation before enabling real purchases.

Keep this integration off while Console only reports readiness. Once the sales server
is connected with new orders paused, verify both origins and the paired secret. Check
that the staff health response reports `checks.sales === true`. From a customer's case,
confirm that the code link opens `/portal?lang=en` or `/portal?lang=ko` according to
the page language, including when the browser prefers the other language.
Use test orders in isolation. Reserve the production code and refund checks for a
separately approved operator purchase before public checkout.

**구매 인증 점검** — 상태 조회 전용 단계에서는 지원센터 구매 인증을 비활성 상태로 유지한다.
신규 주문이 중지된 판매 서버를 연결한 뒤 양쪽 주소와 공유 키 설정을 맞추고 관리자 상태 검사에서
`checks.sales === true`를 확인한다. 브라우저 기본 언어가 달라도 문의 화면에서 포털로 같은
언어가 이어지는지 확인한다. 먼저 격리 환경에서 만료·재사용·회수를 시험하고, 운영 검증은
별도 승인을 받은 운영자 한정 구매와 환불 시험에서 진행한다.

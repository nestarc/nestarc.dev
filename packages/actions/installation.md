---
title: "Run a NestJS agent tool without a database"
pageClass: actions-guide
description: "Try a report lookup without a model key or database. Install @nestarc/actions 0.2.0 on NestJS 11 or 12 and see how a grant blocks access to another report."
---

# Install Actions and run a read

## Try the example without an app {#first-read}

Use Git, Node.js 24.23.0 and npm 11. This runs the [report lookup](https://github.com/nestarc/actions/blob/v0.2.0/examples/read.cjs) from the release tag. You can leave PostgreSQL, HTTP and the model provider out of this first run.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/nestarc/actions.git
cd actions
npm ci --strict-peer-deps --ignore-scripts
npm run example
```

Expect `{ reportId: 'report-1', status: 'ready' }`. In `examples/read.cjs`, change only the report ID in the `service.read` call to `report-2`. Run `npm run example` again. The grant covers only the first report, so the second request fails with `FORBIDDEN`.

With Docker running, use the same checkout to [run the role change exercise](/guide/actions-role-change) and see when the member becomes an admin. Then [test what happens if the reviewer loses access](/blog/nestjs-ai-agent-human-approval#run-the-test).

## Install in an existing NestJS app

Run the install command in your own project. The TypeScript example uses `experimentalDecorators`.

| Dependency | Supported versions for Actions 0.2.0 |
|---|---|
| Node.js | `^22.23.4` or `^24.22.1` |
| `@nestjs/common` and `@nestjs/core` | `^11.2.8` or `^12.0.1` on the same major |
| `reflect-metadata` | `^0.2.2` |
| `rxjs` | `^7.8.2` |

```sh
npm install --strict-peer-deps --save-exact @nestarc/actions@0.2.0
```

## Allow one report

Save this as `report.cts`. The fixed grant represents a test fixture. In production, resolve the actor from authenticated credentials and load the current grant from a trusted source on each check.

```ts
import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import {
  Action, ActionsModule, ActionsService, type Actor, type Invocation, type ReadAction,
} from '@nestarc/actions'

@Action({
  name: 'reports.get',
  permission: 'reports.read',
  mode: 'read',
  parse(input) {
    if (Object.keys(input).length !== 1 || typeof input.reportId !== 'string') {
      throw new Error('Expected one report ID')
    }
    return { reportId: input.reportId }
  },
})
class GetReport implements ReadAction {
  execute({ input }: Invocation) {
    return { reportId: input.reportId, status: 'ready' }
  }
}

const session: Actor = {
  tenantId: 'acme', principalId: 'user-1', agentId: 'agent-1', grantId: 'grant-1',
}

async function main() {
  const app = await NestFactory.createApplicationContext(
    ActionsModule.register({
      actions: [GetReport],
      authorize({ actor, phase, permission, input }) {
        if (phase !== 'read' || permission !== 'reports.read') return false
        if (actor.tenantId !== session.tenantId || actor.principalId !== session.principalId ||
            actor.agentId !== session.agentId || actor.grantId !== session.grantId) return false
        if (input.reportId !== 'report-1') return false
        return { allowed: true, version: 'grant-1.v1' }
      },
    }),
    { logger: false },
  )
  try {
    const actions = app.get(ActionsService)
    console.log(await actions.read(session, 'reports.get', { reportId: 'report-1' }))
  } finally {
    await app.close()
  }
}

main().catch(error => {
  console.error(error.code)
  process.exitCode = 1
})
```

Compile it with the project's TypeScript compiler and Node types installed.

```sh
npx tsc --strict --experimentalDecorators --target ES2022 --module NodeNext report.cts
node report.cjs
```

Expect `{ reportId: 'report-1', status: 'ready' }`. Change the ID **only in the call** to `report-2` and rerun both commands. The policy now returns `false` and the example prints `FORBIDDEN`. Adding an extra input field should produce `INVALID_INPUT`.

## Connect the application

- Register each handler class explicitly in `ActionsModule.register`. Use its `imports` and `providers` options for dependencies. A duplicate name or an incompatible handler fails at startup.
- Keep `parse` deterministic and reject unknown fields. Pass business input only. Keep identity and approval data out of nested objects too.
- Keep reads free of side effects. Without a store, `read` can run but the supplied transaction rejects SQL. With the PostgreSQL adapter, reads use a read-only transaction.
- Filter returned fields for the caller. `ActionsService.list()` is a server-side inventory. Choose exposed tools separately.

Next, [add a PostgreSQL store and an approval step](./approval) or inspect the [core API](/api/actions/).

# @nestarc/actions

## Classes

<a id="api-actionerror"></a>

### ActionError

Defined in: [errors.ts:17](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/errors.ts#L17)

Safe for programmatic handling. No input, identity or database details in the message.

#### Extends

- `Error`

#### Constructors

<a id="api-constructor"></a>

##### Constructor

```ts
new ActionError(code): ActionError;
```

Defined in: [errors.ts:18](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/errors.ts#L18)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `code` | [`ActionErrorCode`](#api-actionerrorcode-1) |

###### Returns

[`ActionError`](#api-actionerror)

###### Overrides

`Error.constructor`

#### Properties

<a id="api-code"></a>

##### code

```ts
readonly code: ActionErrorCode;
```

Defined in: [errors.ts:18](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/errors.ts#L18)

***

<a id="api-actionsmodule"></a>

### ActionsModule

Defined in: [module.ts:12](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/module.ts#L12)

#### Constructors

<a id="api-constructor-1"></a>

##### Constructor

```ts
new ActionsModule(): ActionsModule;
```

###### Returns

[`ActionsModule`](#api-actionsmodule)

#### Methods

<a id="api-register"></a>

##### register()

```ts
static register(options): DynamicModule;
```

Defined in: [module.ts:13](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/module.ts#L13)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`ActionsModuleOptions`](#api-actionsmoduleoptions) |

###### Returns

`DynamicModule`

***

<a id="api-actionsservice"></a>

### ActionsService

Defined in: [service.ts:97](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L97)

#### Constructors

<a id="api-constructor-2"></a>

##### Constructor

```ts
new ActionsService(handlers, options): ActionsService;
```

Defined in: [service.ts:101](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L101)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `handlers` | readonly [`ActionHandler`](#api-actionhandler)[] |
| `options` | [`ActionsOptions`](#api-actionsoptions) |

###### Returns

[`ActionsService`](#api-actionsservice)

#### Methods

<a id="api-decide"></a>

##### decide()

```ts
decide(
   human,
   actionId,
   decision
): Promise<ActionStatus>;
```

Defined in: [service.ts:304](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L304)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `human` | [`Approver`](#api-approver) |
| `actionId` | `string` |
| `decision` | `"approve"` \| `"reject"` \| `"revoke"` |

###### Returns

`Promise`\<[`ActionStatus`](#api-actionstatus)\>

<a id="api-execute"></a>

##### execute()

```ts
execute(actor, actionId): Promise<ActionStatus>;
```

Defined in: [service.ts:329](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L329)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `actor` | [`Actor`](#api-actor-1) |
| `actionId` | `string` |

###### Returns

`Promise`\<[`ActionStatus`](#api-actionstatus)\>

<a id="api-get"></a>

##### get()

```ts
get(actor, actionId): Promise<ActionStatus>;
```

Defined in: [service.ts:229](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L229)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `actor` | [`Actor`](#api-actor-1) |
| `actionId` | `string` |

###### Returns

`Promise`\<[`ActionStatus`](#api-actionstatus)\>

<a id="api-list"></a>

##### list()

```ts
list(): readonly string[];
```

Defined in: [service.ts:113](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L113)

For trusted server-side discovery. Never grant access from this list.

###### Returns

readonly `string`[]

<a id="api-propose"></a>

##### propose()

```ts
propose(
   actor,
   name,
   businessKey,
   data
): Promise<ActionStatus>;
```

Defined in: [service.ts:169](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L169)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `actor` | [`Actor`](#api-actor-1) |
| `name` | `string` |
| `businessKey` | `string` |
| `data` | [`JsonObject`](#api-jsonobject) |

###### Returns

`Promise`\<[`ActionStatus`](#api-actionstatus)\>

<a id="api-read"></a>

##### read()

```ts
read(
   actor,
   name,
   data
): Promise<JsonObject>;
```

Defined in: [service.ts:154](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L154)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `actor` | [`Actor`](#api-actor-1) |
| `name` | `string` |
| `data` | [`JsonObject`](#api-jsonobject) |

###### Returns

`Promise`\<[`JsonObject`](#api-jsonobject)\>

<a id="api-review"></a>

##### review()

```ts
review(human, actionId): Promise<ActionStatus>;
```

Defined in: [service.ts:239](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/service.ts#L239)

Authenticate the reviewer independently of any agent-accessible tool.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `human` | [`Approver`](#api-approver) |
| `actionId` | `string` |

###### Returns

`Promise`\<[`ActionStatus`](#api-actionstatus)\>

## Interfaces

<a id="api-actiondefinition"></a>

### ActionDefinition

Defined in: [contracts.ts:39](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L39)

#### Properties

<a id="api-mode"></a>

##### mode

```ts
readonly mode: "read" | "write";
```

Defined in: [contracts.ts:42](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L42)

<a id="api-name"></a>

##### name

```ts
readonly name: string;
```

Defined in: [contracts.ts:40](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L40)

<a id="api-parse"></a>

##### parse

```ts
readonly parse: (input) => JsonObject;
```

Defined in: [contracts.ts:44](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L44)

Validate and normalize. Throw for unknown fields or invalid values.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`JsonObject`](#api-jsonobject) |

###### Returns

[`JsonObject`](#api-jsonobject)

<a id="api-permission"></a>

##### permission

```ts
readonly permission: string;
```

Defined in: [contracts.ts:41](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L41)

***

<a id="api-actionfailure"></a>

### ActionFailure

Defined in: [outcome.ts:3](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/outcome.ts#L3)

#### Properties

<a id="api-actionid"></a>

##### actionId

```ts
readonly actionId: string;
```

Defined in: [outcome.ts:4](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/outcome.ts#L4)

<a id="api-code-1"></a>

##### code

```ts
readonly code:
  | "EXPIRED"
  | "STALE_PLAN"
  | "UNAVAILABLE"
  | "CHECK_STATUS"
  | "OUTCOME_UNKNOWN";
```

Defined in: [outcome.ts:5](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/outcome.ts#L5)

<a id="api-next"></a>

##### next

```ts
readonly next: "inspect" | "stop" | "new_proposal";
```

Defined in: [outcome.ts:6](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/outcome.ts#L6)

***

<a id="api-actionrecord"></a>

### ActionRecord

Defined in: [contracts.ts:98](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L98)

#### Extends

- `Omit`\<[`ActionStatus`](#api-actionstatus), `"state"` \| `"next"`\>

#### Properties

<a id="api-actionid-1"></a>

##### actionId

```ts
readonly actionId: string;
```

Defined in: [contracts.ts:91](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L91)

###### Inherited from

[`ActionStatus`](#api-actionstatus).[`actionId`](#api-actionid-2)

<a id="api-actor"></a>

##### actor

```ts
readonly actor: Actor;
```

Defined in: [contracts.ts:100](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L100)

<a id="api-approverid"></a>

##### approverId

```ts
readonly approverId: string | null;
```

Defined in: [contracts.ts:106](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L106)

<a id="api-businesskey"></a>

##### businessKey

```ts
readonly businessKey: string;
```

Defined in: [contracts.ts:101](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L101)

<a id="api-digest"></a>

##### digest

```ts
readonly digest: string;
```

Defined in: [contracts.ts:103](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L103)

<a id="api-expiresat"></a>

##### expiresAt

```ts
readonly expiresAt: number;
```

Defined in: [contracts.ts:95](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L95)

###### Inherited from

[`ActionStatus`](#api-actionstatus).[`expiresAt`](#api-expiresat-1)

<a id="api-input"></a>

##### input

```ts
readonly input: JsonObject;
```

Defined in: [contracts.ts:102](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L102)

<a id="api-name-1"></a>

##### name

```ts
readonly name: string;
```

Defined in: [contracts.ts:92](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L92)

###### Inherited from

[`ActionStatus`](#api-actionstatus).[`name`](#api-name-2)

<a id="api-policyversion"></a>

##### policyVersion

```ts
readonly policyVersion: string;
```

Defined in: [contracts.ts:105](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L105)

<a id="api-previewdigest"></a>

##### previewDigest

```ts
readonly previewDigest: string;
```

Defined in: [contracts.ts:104](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L104)

<a id="api-result"></a>

##### result

```ts
readonly result: JsonObject | null;
```

Defined in: [contracts.ts:96](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L96)

###### Inherited from

[`ActionStatus`](#api-actionstatus).[`result`](#api-result-1)

<a id="api-state"></a>

##### state

```ts
readonly state: StoredState;
```

Defined in: [contracts.ts:99](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L99)

<a id="api-summary"></a>

##### summary

```ts
readonly summary: JsonObject;
```

Defined in: [contracts.ts:94](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L94)

###### Inherited from

[`ActionStatus`](#api-actionstatus).[`summary`](#api-summary-1)

***

<a id="api-actionsession"></a>

### ActionSession

Defined in: [contracts.ts:108](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L108)

#### Properties

<a id="api-tx"></a>

##### tx

```ts
readonly tx: ActionTransaction;
```

Defined in: [contracts.ts:109](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L109)

#### Methods

<a id="api-find"></a>

##### find()

```ts
find(actionId, lock): Promise<ActionRecord | undefined>;
```

Defined in: [contracts.ts:111](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L111)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `actionId` | `string` |
| `lock` | `boolean` |

###### Returns

`Promise`\<[`ActionRecord`](#api-actionrecord) \| `undefined`\>

<a id="api-findbykey"></a>

##### findByKey()

```ts
findByKey(name, key): Promise<ActionRecord | undefined>;
```

Defined in: [contracts.ts:112](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L112)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `name` | `string` |
| `key` | `string` |

###### Returns

`Promise`\<[`ActionRecord`](#api-actionrecord) \| `undefined`\>

<a id="api-insert"></a>

##### insert()

```ts
insert(record): Promise<ActionRecord>;
```

Defined in: [contracts.ts:114](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L114)

A concurrent proposal may already own this key. Return the winning row.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `record` | [`ActionRecord`](#api-actionrecord) |

###### Returns

`Promise`\<[`ActionRecord`](#api-actionrecord)\>

<a id="api-now"></a>

##### now()

```ts
now(): Promise<number>;
```

Defined in: [contracts.ts:110](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L110)

###### Returns

`Promise`\<`number`\>

<a id="api-transition"></a>

##### transition()

```ts
transition(
   before,
   after,
   performedBy,
   deadlineMs
): Promise<void>;
```

Defined in: [contracts.ts:115](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L115)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `before` | [`ActionRecord`](#api-actionrecord) |
| `after` | [`ActionRecord`](#api-actionrecord) |
| `performedBy` | `string` |
| `deadlineMs` | `number` |

###### Returns

`Promise`\<`void`\>

***

<a id="api-actionsmoduleoptions"></a>

### ActionsModuleOptions

Defined in: [module.ts:5](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/module.ts#L5)

#### Extends

- [`ActionsOptions`](#api-actionsoptions)

#### Properties

<a id="api-actions"></a>

##### actions

```ts
readonly actions: readonly Type<ActionHandler>[];
```

Defined in: [module.ts:6](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/module.ts#L6)

<a id="api-authorize"></a>

##### authorize?

```ts
readonly authorize?: ActionPolicy;
```

Defined in: [contracts.ts:131](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L131)

###### Inherited from

[`ActionsOptions`](#api-actionsoptions).[`authorize`](#api-authorize-1)

<a id="api-imports"></a>

##### imports?

```ts
readonly imports?: (
  | Type<any>
  | DynamicModule
  | Promise<DynamicModule>
  | ForwardReference<any>)[];
```

Defined in: [module.ts:7](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/module.ts#L7)

<a id="api-providers"></a>

##### providers?

```ts
readonly providers?: Provider[];
```

Defined in: [module.ts:8](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/module.ts#L8)

<a id="api-store"></a>

##### store?

```ts
readonly store?: ActionStore;
```

Defined in: [contracts.ts:130](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L130)

###### Inherited from

[`ActionsOptions`](#api-actionsoptions).[`store`](#api-store-1)

<a id="api-ttlms"></a>

##### ttlMs?

```ts
readonly ttlMs?: number;
```

Defined in: [contracts.ts:133](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L133)

Maximum lifetime of a write proposal in milliseconds. Default 5 minutes.

###### Inherited from

[`ActionsOptions`](#api-actionsoptions).[`ttlMs`](#api-ttlms-1)

***

<a id="api-actionsoptions"></a>

### ActionsOptions

Defined in: [contracts.ts:129](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L129)

#### Extended by

- [`ActionsModuleOptions`](#api-actionsmoduleoptions)

#### Properties

<a id="api-authorize-1"></a>

##### authorize?

```ts
readonly authorize?: ActionPolicy;
```

Defined in: [contracts.ts:131](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L131)

<a id="api-store-1"></a>

##### store?

```ts
readonly store?: ActionStore;
```

Defined in: [contracts.ts:130](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L130)

<a id="api-ttlms-1"></a>

##### ttlMs?

```ts
readonly ttlMs?: number;
```

Defined in: [contracts.ts:133](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L133)

Maximum lifetime of a write proposal in milliseconds. Default 5 minutes.

***

<a id="api-actionstatus"></a>

### ActionStatus

Defined in: [contracts.ts:88](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L88)

#### Properties

<a id="api-actionid-2"></a>

##### actionId

```ts
readonly actionId: string;
```

Defined in: [contracts.ts:91](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L91)

<a id="api-expiresat-1"></a>

##### expiresAt

```ts
readonly expiresAt: number;
```

Defined in: [contracts.ts:95](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L95)

<a id="api-name-2"></a>

##### name

```ts
readonly name: string;
```

Defined in: [contracts.ts:92](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L92)

<a id="api-next-1"></a>

##### next

```ts
readonly next: NextStep;
```

Defined in: [contracts.ts:90](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L90)

Workflow guidance only. The caller still needs authorization for the next step.

<a id="api-result-1"></a>

##### result

```ts
readonly result: JsonObject | null;
```

Defined in: [contracts.ts:96](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L96)

<a id="api-state-1"></a>

##### state

```ts
readonly state: StoredState | "expired";
```

Defined in: [contracts.ts:93](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L93)

<a id="api-summary-1"></a>

##### summary

```ts
readonly summary: JsonObject;
```

Defined in: [contracts.ts:94](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L94)

***

<a id="api-actionstore"></a>

### ActionStore

Defined in: [contracts.ts:122](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L122)

#### Methods

<a id="api-transaction"></a>

##### transaction()

```ts
transaction<T>(
   tenantId,
   readOnly,
   work
): Promise<T>;
```

Defined in: [contracts.ts:123](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L123)

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="api-type-parameter-t"></a> `T` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `tenantId` | `string` |
| `readOnly` | `boolean` |
| `work` | (`session`) => `Promise`\<`T`\> |

###### Returns

`Promise`\<`T`\>

***

<a id="api-actiontransaction"></a>

### ActionTransaction

Defined in: [contracts.ts:18](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L18)

SQL connection bound to this invocation. Do not commit or release it in a handler.

#### Methods

<a id="api-query"></a>

##### query()

```ts
query<Row>(sql, values?): Promise<{
  rows: Row[];
}>;
```

Defined in: [contracts.ts:19](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L19)

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="api-type-parameter-row"></a> `Row` *extends* `Record`\<`string`, `unknown`\> | `Record`\<`string`, `unknown`\> |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `sql` | `string` |
| `values?` | `unknown`[] |

###### Returns

`Promise`\<\{
  `rows`: `Row`[];
\}\>

***

<a id="api-actor-1"></a>

### Actor

Defined in: [contracts.ts:6](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L6)

#### Properties

<a id="api-agentid"></a>

##### agentId

```ts
readonly agentId: string;
```

Defined in: [contracts.ts:9](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L9)

<a id="api-grantid"></a>

##### grantId

```ts
readonly grantId: string;
```

Defined in: [contracts.ts:10](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L10)

<a id="api-principalid"></a>

##### principalId

```ts
readonly principalId: string;
```

Defined in: [contracts.ts:8](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L8)

<a id="api-tenantid"></a>

##### tenantId

```ts
readonly tenantId: string;
```

Defined in: [contracts.ts:7](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L7)

***

<a id="api-approver"></a>

### Approver

Defined in: [contracts.ts:12](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L12)

#### Properties

<a id="api-approverid-1"></a>

##### approverId

```ts
readonly approverId: string;
```

Defined in: [contracts.ts:14](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L14)

<a id="api-tenantid-1"></a>

##### tenantId

```ts
readonly tenantId: string;
```

Defined in: [contracts.ts:13](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L13)

***

<a id="api-execution"></a>

### Execution

Defined in: [contracts.ts:29](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L29)

#### Extends

- [`Invocation`](#api-invocation)

#### Properties

<a id="api-actionid-3"></a>

##### actionId

```ts
readonly actionId: string;
```

Defined in: [contracts.ts:31](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L31)

<a id="api-actor-2"></a>

##### actor

```ts
readonly actor: Actor;
```

Defined in: [contracts.ts:26](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L26)

###### Inherited from

[`Invocation`](#api-invocation).[`actor`](#api-actor-3)

<a id="api-approverid-2"></a>

##### approverId

```ts
readonly approverId: string;
```

Defined in: [contracts.ts:32](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L32)

<a id="api-input-1"></a>

##### input

```ts
readonly input: JsonObject;
```

Defined in: [contracts.ts:27](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L27)

###### Inherited from

[`Invocation`](#api-invocation).[`input`](#api-input-2)

<a id="api-policyversion-1"></a>

##### policyVersion

```ts
readonly policyVersion: string;
```

Defined in: [contracts.ts:30](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L30)

***

<a id="api-invocation"></a>

### Invocation

Defined in: [contracts.ts:25](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L25)

#### Extended by

- [`Execution`](#api-execution)
- [`PolicyCheck`](#api-policycheck)

#### Properties

<a id="api-actor-3"></a>

##### actor

```ts
readonly actor: Actor;
```

Defined in: [contracts.ts:26](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L26)

<a id="api-input-2"></a>

##### input

```ts
readonly input: JsonObject;
```

Defined in: [contracts.ts:27](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L27)

***

<a id="api-jsonobject"></a>

### JsonObject

Defined in: [contracts.ts:2](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L2)

#### Indexable

```ts
[key: string]: JsonValue
```

***

<a id="api-policycheck"></a>

### PolicyCheck

Defined in: [contracts.ts:64](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L64)

#### Extends

- [`Invocation`](#api-invocation)

#### Properties

<a id="api-actionid-4"></a>

##### actionId?

```ts
readonly actionId?: string;
```

Defined in: [contracts.ts:68](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L68)

<a id="api-actor-4"></a>

##### actor

```ts
readonly actor: Actor;
```

Defined in: [contracts.ts:26](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L26)

###### Inherited from

[`Invocation`](#api-invocation).[`actor`](#api-actor-3)

<a id="api-approverid-3"></a>

##### approverId?

```ts
readonly approverId?: string;
```

Defined in: [contracts.ts:70](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L70)

Human currently reviewing the action, or the original approver during execution.

<a id="api-input-3"></a>

##### input

```ts
readonly input: JsonObject;
```

Defined in: [contracts.ts:27](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L27)

###### Inherited from

[`Invocation`](#api-invocation).[`input`](#api-input-2)

<a id="api-name-3"></a>

##### name

```ts
readonly name: string;
```

Defined in: [contracts.ts:65](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L65)

<a id="api-permission-1"></a>

##### permission

```ts
readonly permission: string;
```

Defined in: [contracts.ts:66](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L66)

<a id="api-phase-1"></a>

##### phase

```ts
readonly phase: Phase;
```

Defined in: [contracts.ts:67](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L67)

***

<a id="api-preview"></a>

### Preview

Defined in: [contracts.ts:34](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L34)

#### Properties

<a id="api-summary-2"></a>

##### summary

```ts
readonly summary: JsonObject;
```

Defined in: [contracts.ts:37](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L37)

<a id="api-version"></a>

##### version

```ts
readonly version: string;
```

Defined in: [contracts.ts:36](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L36)

Opaque domain revision. Lock or conditionally update that revision at execution.

***

<a id="api-readaction"></a>

### ReadAction

Defined in: [contracts.ts:46](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L46)

#### Methods

<a id="api-execute-1"></a>

##### execute()

```ts
execute(context, tx): MaybePromise<JsonObject>;
```

Defined in: [contracts.ts:47](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L47)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | [`Invocation`](#api-invocation) |
| `tx` | [`ActionTransaction`](#api-actiontransaction) |

###### Returns

[`MaybePromise`](#api-maybepromise)\<[`JsonObject`](#api-jsonobject)\>

***

<a id="api-writeaction"></a>

### WriteAction

Defined in: [contracts.ts:49](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L49)

#### Methods

<a id="api-execute-2"></a>

##### execute()

```ts
execute(context, tx): MaybePromise<JsonObject>;
```

Defined in: [contracts.ts:51](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L51)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | [`Execution`](#api-execution) |
| `tx` | [`ActionTransaction`](#api-actiontransaction) |

###### Returns

[`MaybePromise`](#api-maybepromise)\<[`JsonObject`](#api-jsonobject)\>

<a id="api-preview-1"></a>

##### preview()

```ts
preview(context, tx): MaybePromise<Preview>;
```

Defined in: [contracts.ts:50](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L50)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `context` | [`Invocation`](#api-invocation) |
| `tx` | [`ActionTransaction`](#api-actiontransaction) |

###### Returns

[`MaybePromise`](#api-maybepromise)\<[`Preview`](#api-preview)\>

## Type Aliases

<a id="api-actionerrorcode-1"></a>

### ActionErrorCode

```ts
type ActionErrorCode =
  | "INVALID_INPUT"
  | "INVALID_IDENTITY"
  | "INVALID_CONFIGURATION"
  | "UNKNOWN_ACTION"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "APPROVAL_REQUIRED"
  | "EXPIRED"
  | "STALE_PLAN"
  | "CONFLICT"
  | "INVALID_STATE"
  | "STORAGE_REQUIRED"
  | "UNSUPPORTED_VERSION";
```

Defined in: [errors.ts:1](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/errors.ts#L1)

***

<a id="api-actionhandler"></a>

### ActionHandler

```ts
type ActionHandler = ReadAction | WriteAction;
```

Defined in: [contracts.ts:53](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L53)

***

<a id="api-actionpolicy"></a>

### ActionPolicy

```ts
type ActionPolicy = (check, tx) => MaybePromise<PolicyDecision>;
```

Defined in: [contracts.ts:81](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L81)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `check` | [`PolicyCheck`](#api-policycheck) |
| `tx` | [`ActionTransaction`](#api-actiontransaction) |

#### Returns

[`MaybePromise`](#api-maybepromise)\<[`PolicyDecision`](#api-policydecision)\>

***

<a id="api-jsonvalue"></a>

### JsonValue

```ts
type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonObject
  | JsonValue[];
```

Defined in: [contracts.ts:1](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L1)

***

<a id="api-maybepromise"></a>

### MaybePromise

```ts
type MaybePromise<T> = T | Promise<T>;
```

Defined in: [contracts.ts:24](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L24)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="api-type-parameter-t-1"></a> `T` |

***

<a id="api-nextstep"></a>

### NextStep

```ts
type NextStep = "review" | "execute" | "stop" | "new_proposal" | "inspect_result";
```

Defined in: [contracts.ts:87](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L87)

***

<a id="api-phase"></a>

### Phase

```ts
type Phase =
  | "read"
  | "propose"
  | "review"
  | "approve"
  | "reject"
  | "revoke"
  | "execute"
  | "inspect";
```

Defined in: [contracts.ts:55](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L55)

***

<a id="api-policydecision"></a>

### PolicyDecision

```ts
type PolicyDecision =
  | false
  | {
  allowed: true;
  expiresAt?: number;
  version: string;
};
```

Defined in: [contracts.ts:72](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L72)

#### Union Members

`false`

***

##### Type Literal

```ts
{
  allowed: true;
  expiresAt?: number;
  version: string;
}
```

| Name | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| `allowed` | `true` | - | [contracts.ts:75](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L75) |
| `expiresAt?` | `number` | Absolute Unix time in milliseconds. | [contracts.ts:79](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L79) |
| `version` | `string` | Revision of grants and policies relevant to this action, stable across phases. | [contracts.ts:77](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L77) |

***

<a id="api-storedstate"></a>

### StoredState

```ts
type StoredState = "pending" | "approved" | "rejected" | "revoked" | "executed";
```

Defined in: [contracts.ts:86](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/contracts.ts#L86)

## Functions

<a id="api-action"></a>

### Action()

```ts
function Action(definition): ClassDecorator;
```

Defined in: [registry.ts:9](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/registry.ts#L9)

Decorate a Nest provider and explicitly register its class in ActionsModule.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `definition` | [`ActionDefinition`](#api-actiondefinition) |

#### Returns

`ClassDecorator`

***

<a id="api-describeactionfailure"></a>

### describeActionFailure()

```ts
function describeActionFailure(actionId, error): ActionFailure;
```

Defined in: [outcome.ts:13](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/outcome.ts#L13)

Map a failed operation on an ID already known to the caller. A lost database
response may have followed a commit. Never instruct an automatic retry.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `actionId` | `string` |
| `error` | `unknown` |

#### Returns

[`ActionFailure`](#api-actionfailure)

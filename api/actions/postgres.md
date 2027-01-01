# postgres

## Classes

<a id="api-postgresactionstore"></a>

### PostgresActionStore

Defined in: [postgres/index.ts:230](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L230)

Pass a pg.Pool. Each operation checks out and releases exactly one connection.

#### Implements

- [`ActionStore`](index.md#api-actionstore)

#### Constructors

<a id="api-constructor"></a>

##### Constructor

```ts
new PostgresActionStore(pool): PostgresActionStore;
```

Defined in: [postgres/index.ts:231](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L231)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `pool` | [`ActionPool`](#api-actionpool) |

###### Returns

[`PostgresActionStore`](#api-postgresactionstore)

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

Defined in: [postgres/index.ts:232](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L232)

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="api-type-parameter-t"></a> `T` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `tenantId` | `string` |
| `readOnly` | `boolean` |
| `work` | (`s`) => `Promise`\<`T`\> |

###### Returns

`Promise`\<`T`\>

###### Implementation of

[`ActionStore`](index.md#api-actionstore).[`transaction`](index.md#api-transaction)

## Interfaces

<a id="api-actionpool"></a>

### ActionPool

Defined in: [postgres/index.ts:61](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L61)

#### Methods

<a id="api-connect"></a>

##### connect()

```ts
connect(): Promise<Connection>;
```

Defined in: [postgres/index.ts:62](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L62)

###### Returns

`Promise`\<`Connection`\>

***

<a id="api-approvalbinding"></a>

### ApprovalBinding

Defined in: [postgres/index.ts:12](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L12)

#### Properties

<a id="api-generationid"></a>

##### generationId?

```ts
readonly generationId?: string;
```

Defined in: [postgres/index.ts:16](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L16)

For a reusable target ID, also bind this lifetime in the proposal's preview.

<a id="api-issuanceid"></a>

##### issuanceId

```ts
readonly issuanceId: string;
```

Defined in: [postgres/index.ts:14](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L14)

Rotate on every loss and regrant of effective reviewer authority.

## Functions

<a id="api-bindactionsession"></a>

### bindActionSession()

```ts
function bindActionSession(tx, tenantId): Promise<ActionSession>;
```

Defined in: [postgres/index.ts:215](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L215)

Adapt an existing host transaction. The caller owns its full commit/rollback boundary.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `tx` | [`ActionTransaction`](index.md#api-actiontransaction) |
| `tenantId` | `string` |

#### Returns

`Promise`\<[`ActionSession`](index.md#api-actionsession)\>

***

<a id="api-bindapproval"></a>

### bindApproval()

```ts
function bindApproval(
   check,
   tx,
   binding
): Promise<void>;
```

Defined in: [postgres/index.ts:24](https://github.com/nestarc/actions/blob/f18df41a5d8c127e7c62c7147374ecc56c7e7289/src/postgres/index.ts#L24)

Record the issuance on approve and require the same binding on execute.
Call in both phases after checking and locking trusted host rows until commit.
Missing or changed bindings throw STALE_PLAN. Requires migration 003.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `check` | [`PolicyCheck`](index.md#api-policycheck) |
| `tx` | [`ActionTransaction`](index.md#api-actiontransaction) |
| `binding` | [`ApprovalBinding`](#api-approvalbinding) |

#### Returns

`Promise`\<`void`\>

# postgres

## Classes

<a id="api-postgresactionstore"></a>

### PostgresActionStore

Defined in: [postgres/index.ts:183](https://github.com/nestarc/actions/blob/029de494509962da744a12fd5dfb5a6cc7811e31/src/postgres/index.ts#L183)

Pass a pg.Pool. Each operation checks out and releases exactly one connection.

#### Implements

- [`ActionStore`](index.md#actionstore)

#### Constructors

<a id="api-constructor"></a>

##### Constructor

```ts
new PostgresActionStore(pool): PostgresActionStore;
```

Defined in: [postgres/index.ts:184](https://github.com/nestarc/actions/blob/029de494509962da744a12fd5dfb5a6cc7811e31/src/postgres/index.ts#L184)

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
work): Promise<T>;
```

Defined in: [postgres/index.ts:185](https://github.com/nestarc/actions/blob/029de494509962da744a12fd5dfb5a6cc7811e31/src/postgres/index.ts#L185)

###### Type Parameters

| Type Parameter |
| ------ |
| `T` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `tenantId` | `string` |
| `readOnly` | `boolean` |
| `work` | (`s`) => `Promise`\<`T`\> |

###### Returns

`Promise`\<`T`\>

###### Implementation of

[`ActionStore`](index.md#actionstore).[`transaction`](index.md#transaction)

## Interfaces

<a id="api-actionpool"></a>

### ActionPool

Defined in: [postgres/index.ts:14](https://github.com/nestarc/actions/blob/029de494509962da744a12fd5dfb5a6cc7811e31/src/postgres/index.ts#L14)

#### Methods

<a id="api-connect"></a>

##### connect()

```ts
connect(): Promise<Connection>;
```

Defined in: [postgres/index.ts:15](https://github.com/nestarc/actions/blob/029de494509962da744a12fd5dfb5a6cc7811e31/src/postgres/index.ts#L15)

###### Returns

`Promise`\<`Connection`\>

## Functions

<a id="api-bindactionsession"></a>

### bindActionSession()

```ts
function bindActionSession(tx, tenantId): Promise<ActionSession>;
```

Defined in: [postgres/index.ts:168](https://github.com/nestarc/actions/blob/029de494509962da744a12fd5dfb5a6cc7811e31/src/postgres/index.ts#L168)

Adapt an existing host transaction. The caller owns its full commit/rollback boundary.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `tx` | [`ActionTransaction`](index.md#actiontransaction) |
| `tenantId` | `string` |

#### Returns

`Promise`\<[`ActionSession`](index.md#actionsession)\>

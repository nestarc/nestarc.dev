# testing

## Classes

<a id="api-testpaginationmodule"></a>

### TestPaginationModule

Defined in: [src/testing/test-pagination.module.ts:6](https://github.com/nestarc/nestjs-pagination/blob/b2bcf8dadcaf05d7adb48fb6f0b7ec3f87f73df0/src/testing/test-pagination.module.ts#L6)

#### Constructors

<a id="api-constructor"></a>

##### Constructor

```ts
new TestPaginationModule(): TestPaginationModule;
```

###### Returns

[`TestPaginationModule`](#api-testpaginationmodule)

#### Methods

<a id="api-register"></a>

##### register()

```ts
static register(options?): DynamicModule;
```

Defined in: [src/testing/test-pagination.module.ts:7](https://github.com/nestarc/nestjs-pagination/blob/b2bcf8dadcaf05d7adb48fb6f0b7ec3f87f73df0/src/testing/test-pagination.module.ts#L7)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options?` | [`PaginationModuleOptions`](index.md#api-paginationmoduleoptions) |

###### Returns

`DynamicModule`

## Functions

<a id="api-createpaginatequery"></a>

### createPaginateQuery()

```ts
function createPaginateQuery(overrides?): PaginateQuery;
```

Defined in: [src/testing/create-paginate-query.ts:3](https://github.com/nestarc/nestjs-pagination/blob/b2bcf8dadcaf05d7adb48fb6f0b7ec3f87f73df0/src/testing/create-paginate-query.ts#L3)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `overrides?` | `Partial`\<[`PaginateQuery`](index.md#api-paginatequery)\> |

#### Returns

[`PaginateQuery`](index.md#api-paginatequery)

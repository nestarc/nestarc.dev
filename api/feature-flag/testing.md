# testing

> Published 0.6.0 API. For targeting, tenant-context, and custom-provider usage, read [the agent guide and upgrade guidance](https://nestarc.dev/packages/feature-flag/agent-guide#version-boundary). Signatures and source links describe this published release.


## Classes

<a id="api-testfeatureflagcontroller"></a>

### TestFeatureFlagController

Defined in: [src/testing/test-feature-flag.module.ts:71](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L71)

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| <a id="api-type-parameter-tflags"></a> `TFlags` *extends* [`FlagRegistry`](index.md#api-flagregistry) | [`FlagRegistry`](index.md#api-flagregistry) |

#### Constructors

<a id="api-constructor"></a>

##### Constructor

```ts
new TestFeatureFlagController<TFlags>(defaults, overrides?): TestFeatureFlagController<TFlags>;
```

Defined in: [src/testing/test-feature-flag.module.ts:75](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L75)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `defaults` | `Record`\<`string`, `boolean`\> |
| `overrides?` | `Partial`\<`Record`\<[`FlagKey`](index.md#api-flagkey-3)\<`TFlags`\>, `boolean`\>\> |

###### Returns

[`TestFeatureFlagController`](#api-testfeatureflagcontroller)\<`TFlags`\>

#### Methods

<a id="api-evaluateall"></a>

##### evaluateAll()

```ts
evaluateAll(): Record<string, boolean>;
```

Defined in: [src/testing/test-feature-flag.module.ts:95](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L95)

###### Returns

`Record`\<`string`, `boolean`\>

<a id="api-findall"></a>

##### findAll()

```ts
findAll(): FeatureFlagWithOverrides[];
```

Defined in: [src/testing/test-feature-flag.module.ts:122](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L122)

###### Returns

[`FeatureFlagWithOverrides`](index.md#api-featureflagwithoverrides)[]

<a id="api-findflag"></a>

##### findFlag()

```ts
findFlag(key): FeatureFlagWithOverrides;
```

Defined in: [src/testing/test-feature-flag.module.ts:114](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L114)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |

###### Returns

[`FeatureFlagWithOverrides`](index.md#api-featureflagwithoverrides)

<a id="api-getdetails"></a>

##### getDetails()

```ts
getDetails(key, options?): BooleanEvaluationDetails;
```

Defined in: [src/testing/test-feature-flag.module.ts:99](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L99)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `options?` | [`EvaluateBooleanOptions`](index.md#api-evaluatebooleanoptions) |

###### Returns

[`BooleanEvaluationDetails`](index.md#api-booleanevaluationdetails)

<a id="api-isenabled"></a>

##### isEnabled()

```ts
isEnabled(key, options?): boolean;
```

Defined in: [src/testing/test-feature-flag.module.ts:91](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L91)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `string` |
| `options?` | [`EvaluateBooleanOptions`](index.md#api-evaluatebooleanoptions) |

###### Returns

`boolean`

<a id="api-reset"></a>

##### reset()

```ts
reset(): void;
```

Defined in: [src/testing/test-feature-flag.module.ts:87](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L87)

###### Returns

`void`

<a id="api-set"></a>

##### set()

```ts
set<K>(key, value): void;
```

Defined in: [src/testing/test-feature-flag.module.ts:83](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L83)

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="api-type-parameter-k"></a> `K` *extends* `string` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `key` | `K` |
| `value` | `boolean` |

###### Returns

`void`

***

<a id="api-testfeatureflagmodule"></a>

### TestFeatureFlagModule

Defined in: [src/testing/test-feature-flag.module.ts:31](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L31)

#### Constructors

<a id="api-constructor-1"></a>

##### Constructor

```ts
new TestFeatureFlagModule(): TestFeatureFlagModule;
```

###### Returns

[`TestFeatureFlagModule`](#api-testfeatureflagmodule)

#### Methods

<a id="api-register"></a>

##### register()

```ts
static register(flags?): DynamicModule;
```

Defined in: [src/testing/test-feature-flag.module.ts:32](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L32)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `flags?` | `Record`\<`string`, `boolean`\> |

###### Returns

`DynamicModule`

<a id="api-registerregistry"></a>

##### registerRegistry()

```ts
static registerRegistry<TFlags>(flags, options?): DynamicModule;
```

Defined in: [src/testing/test-feature-flag.module.ts:37](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L37)

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="api-type-parameter-tflags-1"></a> `TFlags` *extends* [`FlagRegistry`](index.md#api-flagregistry) |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `flags` | `TFlags` |
| `options?` | [`TestFeatureFlagRegistryOptions`](#api-testfeatureflagregistryoptions)\<`TFlags`\> |

###### Returns

`DynamicModule`

## Interfaces

<a id="api-testfeatureflagregistryoptions"></a>

### TestFeatureFlagRegistryOptions

Defined in: [src/testing/test-feature-flag.module.ts:67](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L67)

#### Type Parameters

| Type Parameter |
| ------ |
| <a id="api-type-parameter-tflags-2"></a> `TFlags` *extends* [`FlagRegistry`](index.md#api-flagregistry) |

#### Properties

<a id="api-overrides"></a>

##### overrides?

```ts
overrides?: Partial<Record<Extract<keyof TFlags, string>, boolean>>;
```

Defined in: [src/testing/test-feature-flag.module.ts:68](https://github.com/nestarc/nestjs-feature-flag/blob/b3abf19a213a5bc06a12bc5c8e24cb75f7dd9f82/src/testing/test-feature-flag.module.ts#L68)

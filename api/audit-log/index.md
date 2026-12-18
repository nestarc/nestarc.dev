# @nestarc/audit-log

> Published 0.9.1 API. Start with [the runnable example](/packages/audit-log/quickstart), [incremental adoption](/packages/audit-log/adoption), or [migration guidance](/packages/audit-log/migration). Signatures and source links below come from the immutable release.


## Classes

<a id="api-auditactormiddleware"></a>

### AuditActorMiddleware

Defined in: [src/middleware/audit-actor.middleware.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/middleware/audit-actor.middleware.ts#L23)

#### Implements

- `NestMiddleware`

#### Constructors

<a id="api-constructor"></a>

##### Constructor

```ts
new AuditActorMiddleware(options): AuditActorMiddleware;
```

Defined in: [src/middleware/audit-actor.middleware.ts:24](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/middleware/audit-actor.middleware.ts#L24)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditLogModuleOptions`](#api-auditlogmoduleoptions) |

###### Returns

[`AuditActorMiddleware`](#api-auditactormiddleware)

#### Methods

<a id="api-use"></a>

##### use()

```ts
use(
   req,
   _res,
next): Promise<void>;
```

Defined in: [src/middleware/audit-actor.middleware.ts:29](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/middleware/audit-actor.middleware.ts#L29)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `req` | `any` |
| `_res` | `any` |
| `next` | () => `void` |

###### Returns

`Promise`\<`void`\>

###### Implementation of

```ts
NestMiddleware.use
```

***

<a id="api-auditcontext"></a>

### AuditContext

Defined in: [src/services/audit-context.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L12)

#### Constructors

<a id="api-constructor-1"></a>

##### Constructor

```ts
new AuditContext(): AuditContext;
```

###### Returns

[`AuditContext`](#api-auditcontext)

#### Methods

<a id="api-getactionoverride"></a>

##### getActionOverride()

```ts
static getActionOverride(): string | undefined;
```

Defined in: [src/services/audit-context.ts:35](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L35)

###### Returns

`string` \| `undefined`

<a id="api-getactor"></a>

##### getActor()

```ts
static getActor(): AuditActor | null;
```

Defined in: [src/services/audit-context.ts:27](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L27)

###### Returns

[`AuditActor`](#api-auditactor) \| `null`

<a id="api-getmetadata"></a>

##### getMetadata()

```ts
static getMetadata(): Record<string, unknown> | undefined;
```

Defined in: [src/services/audit-context.ts:48](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L48)

###### Returns

`Record`\<`string`, `unknown`\> \| `undefined`

<a id="api-getreason"></a>

##### getReason()

```ts
static getReason(): string | undefined;
```

Defined in: [src/services/audit-context.ts:58](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L58)

###### Returns

`string` \| `undefined`

<a id="api-getstore"></a>

##### getStore()

```ts
static getStore(): AuditContextStore | undefined;
```

Defined in: [src/services/audit-context.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L23)

###### Returns

[`AuditContextStore`](#api-auditcontextstore) \| `undefined`

<a id="api-isnoaudit"></a>

##### isNoAudit()

```ts
static isNoAudit(): boolean;
```

Defined in: [src/services/audit-context.ts:31](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L31)

###### Returns

`boolean`

<a id="api-run"></a>

##### run()

```ts
static run<T>(store, fn): T;
```

Defined in: [src/services/audit-context.ts:15](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L15)

###### Type Parameters

| Type Parameter |
| ------ |
| `T` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `store` | [`AuditContextStore`](#api-auditcontextstore) |
| `fn` | () => `T` |

###### Returns

`T`

<a id="api-runas"></a>

##### runAs()

```ts
static runAs<T>(actor, fn): T;
```

Defined in: [src/services/audit-context.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L19)

###### Type Parameters

| Type Parameter |
| ------ |
| `T` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `actor` | [`AuditActor`](#api-auditactor) |
| `fn` | () => `T` |

###### Returns

`T`

<a id="api-setmetadata"></a>

##### setMetadata()

```ts
static setMetadata(metadata): void;
```

Defined in: [src/services/audit-context.ts:39](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L39)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `metadata` | `Record`\<`string`, `unknown`\> |

###### Returns

`void`

<a id="api-setreason"></a>

##### setReason()

```ts
static setReason(reason): void;
```

Defined in: [src/services/audit-context.ts:52](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L52)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `reason` | `string` |

###### Returns

`void`

***

<a id="api-auditinputerror"></a>

### AuditInputError

Defined in: [src/services/manual-audit-validation.ts:7](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-validation.ts#L7)

A strict manual-input failure. Messages identify fields, never their values.

#### Extends

- `Error`

#### Constructors

<a id="api-constructor-2"></a>

##### Constructor

```ts
new AuditInputError(
   code,
   field,
   detail): AuditInputError;
```

Defined in: [src/services/manual-audit-validation.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-validation.ts#L10)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `code` | [`AuditInputErrorCode`](#api-auditinputerrorcode-1) |
| `field` | `string` |
| `detail` | `string` |

###### Returns

[`AuditInputError`](#api-auditinputerror)

###### Overrides

```ts
Error.constructor
```

#### Properties

<a id="api-cause"></a>

##### cause?

```ts
optional cause?: unknown;
```

Defined in: node\_modules/typescript/lib/lib.es2022.error.d.ts:26

###### Inherited from

```ts
Error.cause
```

<a id="api-code-1"></a>

##### code

```ts
readonly code: AuditInputErrorCode;
```

Defined in: [src/services/manual-audit-validation.ts:11](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-validation.ts#L11)

<a id="api-field"></a>

##### field

```ts
readonly field: string;
```

Defined in: [src/services/manual-audit-validation.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-validation.ts#L12)

<a id="api-message"></a>

##### message

```ts
message: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1077

###### Inherited from

```ts
Error.message
```

<a id="api-name"></a>

##### name

```ts
readonly name: "AuditInputError" = 'AuditInputError';
```

Defined in: [src/services/manual-audit-validation.ts:8](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-validation.ts#L8)

###### Overrides

```ts
Error.name
```

<a id="api-stack"></a>

##### stack?

```ts
optional stack?: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1078

###### Inherited from

```ts
Error.stack
```

<a id="api-stacktracelimit"></a>

##### stackTraceLimit

```ts
static stackTraceLimit: number;
```

Defined in: node\_modules/@types/node/globals.d.ts:67

The `Error.stackTraceLimit` property specifies the number of stack frames
collected by a stack trace (whether generated by `new Error().stack` or
`Error.captureStackTrace(obj)`).

The default value is `10` but may be set to any valid JavaScript number. Changes
will affect any stack trace captured _after_ the value has been changed.

If set to a non-number value, or set to a negative number, stack traces will
not capture any frames.

###### Inherited from

```ts
Error.stackTraceLimit
```

#### Methods

<a id="api-capturestacktrace"></a>

##### captureStackTrace()

```ts
static captureStackTrace(targetObject, constructorOpt?): void;
```

Defined in: node\_modules/@types/node/globals.d.ts:51

Creates a `.stack` property on `targetObject`, which when accessed returns
a string representing the location in the code at which
`Error.captureStackTrace()` was called.

```js
const myObject = {};
Error.captureStackTrace(myObject);
myObject.stack;  // Similar to `new Error().stack`
```

The first line of the trace will be prefixed with
`${myObject.name}: ${myObject.message}`.

The optional `constructorOpt` argument accepts a function. If given, all frames
above `constructorOpt`, including `constructorOpt`, will be omitted from the
generated stack trace.

The `constructorOpt` argument is useful for hiding implementation
details of error generation from the user. For instance:

```js
function a() {
  b();
}

function b() {
  c();
}

function c() {
  // Create an error without stack trace to avoid calculating the stack trace twice.
  const { stackTraceLimit } = Error;
  Error.stackTraceLimit = 0;
  const error = new Error();
  Error.stackTraceLimit = stackTraceLimit;

  // Capture the stack trace above function b
  Error.captureStackTrace(error, b); // Neither function c, nor b is included in the stack trace
  throw error;
}

a();
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `targetObject` | `object` |
| `constructorOpt?` | `Function` |

###### Returns

`void`

###### Inherited from

```ts
Error.captureStackTrace
```

<a id="api-preparestacktrace"></a>

##### prepareStackTrace()

```ts
static prepareStackTrace(err, stackTraces): any;
```

Defined in: node\_modules/@types/node/globals.d.ts:55

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `err` | `Error` |
| `stackTraces` | `CallSite`[] |

###### Returns

`any`

###### See

https://v8.dev/docs/stack-trace-api#customizing-stack-traces

###### Inherited from

```ts
Error.prepareStackTrace
```

***

<a id="api-auditinterceptor"></a>

### AuditInterceptor

Defined in: [src/interceptors/audit.interceptor.ts:16](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interceptors/audit.interceptor.ts#L16)

#### Implements

- `NestInterceptor`

#### Constructors

<a id="api-constructor-3"></a>

##### Constructor

```ts
new AuditInterceptor(reflector): AuditInterceptor;
```

Defined in: [src/interceptors/audit.interceptor.ts:17](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interceptors/audit.interceptor.ts#L17)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `reflector` | `Reflector` |

###### Returns

[`AuditInterceptor`](#api-auditinterceptor)

#### Methods

<a id="api-intercept"></a>

##### intercept()

```ts
intercept(context, next): Observable<any>;
```

Defined in: [src/interceptors/audit.interceptor.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interceptors/audit.interceptor.ts#L19)

Method to implement a custom interceptor.

###### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `context` | `ExecutionContext` | an `ExecutionContext` object providing methods to access the route handler and class about to be invoked. |
| `next` | `CallHandler` | a reference to the `CallHandler`, which provides access to an `Observable` representing the response stream from the route handler. |

###### Returns

`Observable`\<`any`\>

###### Implementation of

```ts
NestInterceptor.intercept
```

***

<a id="api-auditlogmodule"></a>

### AuditLogModule

Defined in: [src/audit-log.module.ts:22](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/audit-log.module.ts#L22)

#### Implements

- `NestModule`

#### Constructors

<a id="api-constructor-4"></a>

##### Constructor

```ts
new AuditLogModule(options): AuditLogModule;
```

Defined in: [src/audit-log.module.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/audit-log.module.ts#L23)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditLogModuleOptions`](#api-auditlogmoduleoptions) |

###### Returns

[`AuditLogModule`](#api-auditlogmodule)

#### Methods

<a id="api-configure"></a>

##### configure()

```ts
configure(consumer): void;
```

Defined in: [src/audit-log.module.ts:28](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/audit-log.module.ts#L28)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `consumer` | `MiddlewareConsumer` |

###### Returns

`void`

###### Implementation of

```ts
NestModule.configure
```

<a id="api-forroot"></a>

##### forRoot()

```ts
static forRoot(options): DynamicModule;
```

Defined in: [src/audit-log.module.ts:35](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/audit-log.module.ts#L35)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditLogModuleOptions`](#api-auditlogmoduleoptions) |

###### Returns

`DynamicModule`

<a id="api-forrootasync"></a>

##### forRootAsync()

```ts
static forRootAsync(options): DynamicModule;
```

Defined in: [src/audit-log.module.ts:54](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/audit-log.module.ts#L54)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditLogModuleAsyncOptions`](#api-auditlogmoduleasyncoptions) |

###### Returns

`DynamicModule`

***

<a id="api-auditservice"></a>

### AuditService

Defined in: [src/services/audit.service.ts:100](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L100)

#### Constructors

<a id="api-constructor-5"></a>

##### Constructor

```ts
new AuditService(options): AuditService;
```

Defined in: [src/services/audit.service.ts:110](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L110)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditLogModuleOptions`](#api-auditlogmoduleoptions) |

###### Returns

[`AuditService`](#api-auditservice)

#### Methods

<a id="api-exportcsv"></a>

##### exportCsv()

```ts
exportCsv(options): Readable;
```

Defined in: [src/services/audit.service.ts:428](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L428)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditCsvOptions`](#api-auditcsvoptions) |

###### Returns

`Readable`

<a id="api-getbyid"></a>

##### getById()

```ts
getById(id, options?): Promise<AuditEntry | null>;
```

Defined in: [src/services/audit.service.ts:417](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L417)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `id` | `string` |
| `options` | [`AuditGetByIdOptions`](#api-auditgetbyidoptions) |

###### Returns

`Promise`\<[`AuditEntry`](#api-auditentry) \| `null`\>

<a id="api-getcapabilities"></a>

##### getCapabilities()

```ts
getCapabilities(): Readonly<AuditServiceCapabilities>;
```

Defined in: [src/services/audit.service.ts:220](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L220)

###### Returns

`Readonly`\<[`AuditServiceCapabilities`](#api-auditservicecapabilities)\>

<a id="api-log"></a>

##### log()

```ts
log(input, tx?): Promise<void>;
```

Defined in: [src/services/audit.service.ts:143](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L143)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`ManualAuditLogInput`](#api-manualauditloginput) |
| `tx?` | `any` |

###### Returns

`Promise`\<`void`\>

<a id="api-prune"></a>

##### prune()

```ts
prune(options): Promise<AuditPruneResult>;
```

Defined in: [src/services/audit.service.ts:434](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L434)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditPruneOptions`](#api-auditpruneoptions) |

###### Returns

`Promise`\<[`AuditPruneResult`](#api-auditpruneresult)\>

<a id="api-query"></a>

##### query()

```ts
query(options): Promise<AuditQueryResult>;
```

Defined in: [src/services/audit.service.ts:413](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L413)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditQueryOptions`](#api-auditqueryoptions) |

###### Returns

`Promise`\<[`AuditQueryResult`](#api-auditqueryresult)\>

<a id="api-scan"></a>

##### scan()

```ts
scan(options): AsyncIterable<AuditScanPage>;
```

Defined in: [src/services/audit.service.ts:424](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L424)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditScanOptions`](#api-auditscanoptions) |

###### Returns

`AsyncIterable`\<[`AuditScanPage`](#api-auditscanpage)\>

<a id="api-withmanualtransaction"></a>

##### withManualTransaction()

```ts
withManualTransaction<TClient, TResult>(
   client,
   callback,
options?): Promise<TResult>;
```

Defined in: [src/services/audit.service.ts:193](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L193)

Own a transaction and supply a writer that cannot fall back to the base client.

###### Type Parameters

| Type Parameter |
| ------ |
| `TClient` *extends* [`ManualAuditTransactionHost`](#api-manualaudittransactionhost) |
| `TResult` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `client` | `TClient` |
| `callback` | (`scope`) => `Promise`\<`TResult`\> |
| `options?` | [`ManualAuditTransactionOptions`](#api-manualaudittransactionoptions) |

###### Returns

`Promise`\<`TResult`\>

***

<a id="api-auditstreamdeliveryerror"></a>

### AuditStreamDeliveryError

Defined in: [src/stream/audit-stream.ts:79](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L79)

#### Extends

- `Error`

#### Constructors

<a id="api-constructor-6"></a>

##### Constructor

```ts
new AuditStreamDeliveryError(message, options): AuditStreamDeliveryError;
```

Defined in: [src/stream/audit-stream.ts:84](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L84)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `message` | `string` |
| `options` | \{ `cause?`: `unknown`; `retryAfterMs?`: `number`; `status?`: `number`; `terminal`: `boolean`; \} |
| `options.cause?` | `unknown` |
| `options.retryAfterMs?` | `number` |
| `options.status?` | `number` |
| `options.terminal` | `boolean` |

###### Returns

[`AuditStreamDeliveryError`](#api-auditstreamdeliveryerror)

###### Overrides

```ts
Error.constructor
```

#### Properties

<a id="api-cause-1"></a>

##### cause?

```ts
optional cause?: unknown;
```

Defined in: node\_modules/typescript/lib/lib.es2022.error.d.ts:26

###### Inherited from

```ts
Error.cause
```

<a id="api-message-1"></a>

##### message

```ts
message: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1077

###### Inherited from

```ts
Error.message
```

<a id="api-name-1"></a>

##### name

```ts
name: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1076

###### Inherited from

```ts
Error.name
```

<a id="api-retryafterms"></a>

##### retryAfterMs?

```ts
readonly optional retryAfterMs?: number;
```

Defined in: [src/stream/audit-stream.ts:82](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L82)

<a id="api-stack-1"></a>

##### stack?

```ts
optional stack?: string;
```

Defined in: node\_modules/typescript/lib/lib.es5.d.ts:1078

###### Inherited from

```ts
Error.stack
```

<a id="api-stacktracelimit-1"></a>

##### stackTraceLimit

```ts
static stackTraceLimit: number;
```

Defined in: node\_modules/@types/node/globals.d.ts:67

The `Error.stackTraceLimit` property specifies the number of stack frames
collected by a stack trace (whether generated by `new Error().stack` or
`Error.captureStackTrace(obj)`).

The default value is `10` but may be set to any valid JavaScript number. Changes
will affect any stack trace captured _after_ the value has been changed.

If set to a non-number value, or set to a negative number, stack traces will
not capture any frames.

###### Inherited from

```ts
Error.stackTraceLimit
```

<a id="api-status-1"></a>

##### status?

```ts
readonly optional status?: number;
```

Defined in: [src/stream/audit-stream.ts:81](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L81)

<a id="api-terminal"></a>

##### terminal

```ts
readonly terminal: boolean;
```

Defined in: [src/stream/audit-stream.ts:80](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L80)

#### Methods

<a id="api-capturestacktrace-1"></a>

##### captureStackTrace()

```ts
static captureStackTrace(targetObject, constructorOpt?): void;
```

Defined in: node\_modules/@types/node/globals.d.ts:51

Creates a `.stack` property on `targetObject`, which when accessed returns
a string representing the location in the code at which
`Error.captureStackTrace()` was called.

```js
const myObject = {};
Error.captureStackTrace(myObject);
myObject.stack;  // Similar to `new Error().stack`
```

The first line of the trace will be prefixed with
`${myObject.name}: ${myObject.message}`.

The optional `constructorOpt` argument accepts a function. If given, all frames
above `constructorOpt`, including `constructorOpt`, will be omitted from the
generated stack trace.

The `constructorOpt` argument is useful for hiding implementation
details of error generation from the user. For instance:

```js
function a() {
  b();
}

function b() {
  c();
}

function c() {
  // Create an error without stack trace to avoid calculating the stack trace twice.
  const { stackTraceLimit } = Error;
  Error.stackTraceLimit = 0;
  const error = new Error();
  Error.stackTraceLimit = stackTraceLimit;

  // Capture the stack trace above function b
  Error.captureStackTrace(error, b); // Neither function c, nor b is included in the stack trace
  throw error;
}

a();
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `targetObject` | `object` |
| `constructorOpt?` | `Function` |

###### Returns

`void`

###### Inherited from

```ts
Error.captureStackTrace
```

<a id="api-preparestacktrace-1"></a>

##### prepareStackTrace()

```ts
static prepareStackTrace(err, stackTraces): any;
```

Defined in: node\_modules/@types/node/globals.d.ts:55

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `err` | `Error` |
| `stackTraces` | `CallSite`[] |

###### Returns

`any`

###### See

https://v8.dev/docs/stack-trace-api#customizing-stack-traces

###### Inherited from

```ts
Error.prepareStackTrace
```

***

<a id="api-auditstreamrunner"></a>

### AuditStreamRunner

Defined in: [src/stream/audit-stream.ts:104](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L104)

#### Constructors

<a id="api-constructor-7"></a>

##### Constructor

```ts
new AuditStreamRunner(auditService, options): AuditStreamRunner;
```

Defined in: [src/stream/audit-stream.ts:105](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L105)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `auditService` | `Pick`\<[`AuditService`](#api-auditservice), `"scan"`\> |
| `options` | [`AuditStreamRunnerOptions`](#api-auditstreamrunneroptions) |

###### Returns

[`AuditStreamRunner`](#api-auditstreamrunner)

#### Methods

<a id="api-runonce"></a>

##### runOnce()

```ts
runOnce(input?): Promise<AuditStreamRunResult>;
```

Defined in: [src/stream/audit-stream.ts:112](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L112)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | \{ `signal?`: `AbortSignal`; \} |
| `input.signal?` | `AbortSignal` |

###### Returns

`Promise`\<[`AuditStreamRunResult`](#api-auditstreamrunresult)\>

***

<a id="api-datadogauditstreamsink"></a>

### DatadogAuditStreamSink

Defined in: [src/stream/provider-sinks.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L19)

#### Implements

- [`AuditStreamSink`](#api-auditstreamsink)

#### Constructors

<a id="api-constructor-8"></a>

##### Constructor

```ts
new DatadogAuditStreamSink(options): DatadogAuditStreamSink;
```

Defined in: [src/stream/provider-sinks.ts:22](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L22)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`DatadogAuditStreamSinkOptions`](#api-datadogauditstreamsinkoptions) |

###### Returns

[`DatadogAuditStreamSink`](#api-datadogauditstreamsink)

#### Methods

<a id="api-deliver-1"></a>

##### deliver()

```ts
deliver(entries, context): Promise<void>;
```

Defined in: [src/stream/provider-sinks.ts:44](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L44)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `entries` | readonly [`AuditEntry`](#api-auditentry)[] |
| `context` | [`AuditStreamBatchContext`](#api-auditstreambatchcontext) |

###### Returns

`Promise`\<`void`\>

###### Implementation of

[`AuditStreamSink`](#api-auditstreamsink).[`deliver`](#api-deliver)

***

<a id="api-httpauditstreamsink"></a>

### HttpAuditStreamSink

Defined in: [src/stream/http-sink.ts:22](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L22)

#### Implements

- [`AuditStreamSink`](#api-auditstreamsink)

#### Constructors

<a id="api-constructor-9"></a>

##### Constructor

```ts
new HttpAuditStreamSink(options): HttpAuditStreamSink;
```

Defined in: [src/stream/http-sink.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L23)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`HttpAuditStreamSinkOptions`](#api-httpauditstreamsinkoptions) |

###### Returns

[`HttpAuditStreamSink`](#api-httpauditstreamsink)

#### Methods

<a id="api-deliver-2"></a>

##### deliver()

```ts
deliver(entries, context): Promise<void>;
```

Defined in: [src/stream/http-sink.ts:35](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L35)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `entries` | readonly [`AuditEntry`](#api-auditentry)[] |
| `context` | [`AuditStreamBatchContext`](#api-auditstreambatchcontext) |

###### Returns

`Promise`\<`void`\>

###### Implementation of

[`AuditStreamSink`](#api-auditstreamsink).[`deliver`](#api-deliver)

***

<a id="api-objectstorageauditstreamsink"></a>

### ObjectStorageAuditStreamSink

Defined in: [src/stream/provider-sinks.ts:115](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L115)

#### Implements

- [`AuditStreamSink`](#api-auditstreamsink)

#### Constructors

<a id="api-constructor-10"></a>

##### Constructor

```ts
new ObjectStorageAuditStreamSink(options): ObjectStorageAuditStreamSink;
```

Defined in: [src/stream/provider-sinks.ts:116](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L116)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`ObjectStorageAuditStreamSinkOptions`](#api-objectstorageauditstreamsinkoptions) |

###### Returns

[`ObjectStorageAuditStreamSink`](#api-objectstorageauditstreamsink)

#### Methods

<a id="api-deliver-3"></a>

##### deliver()

```ts
deliver(entries, context): Promise<void>;
```

Defined in: [src/stream/provider-sinks.ts:122](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L122)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `entries` | readonly [`AuditEntry`](#api-auditentry)[] |
| `context` | [`AuditStreamBatchContext`](#api-auditstreambatchcontext) |

###### Returns

`Promise`\<`void`\>

###### Implementation of

[`AuditStreamSink`](#api-auditstreamsink).[`deliver`](#api-deliver)

***

<a id="api-postgresauditstreamstore"></a>

### PostgresAuditStreamStore

Defined in: [src/stream/postgres-store.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L23)

#### Implements

- [`AuditStreamCheckpointStore`](#api-auditstreamcheckpointstore)
- [`AuditStreamDeadLetterStore`](#api-auditstreamdeadletterstore)

#### Constructors

<a id="api-constructor-11"></a>

##### Constructor

```ts
new PostgresAuditStreamStore(options): PostgresAuditStreamStore;
```

Defined in: [src/stream/postgres-store.ts:30](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L30)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`PostgresAuditStreamStoreOptions`](#api-postgresauditstreamstoreoptions) |

###### Returns

[`PostgresAuditStreamStore`](#api-postgresauditstreamstore)

#### Methods

<a id="api-load-1"></a>

##### load()

```ts
load(streamId): Promise<AuditStreamState | null>;
```

Defined in: [src/stream/postgres-store.ts:40](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L40)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `streamId` | `string` |

###### Returns

`Promise`\<[`AuditStreamState`](#api-auditstreamstate) \| `null`\>

###### Implementation of

[`AuditStreamCheckpointStore`](#api-auditstreamcheckpointstore).[`load`](#api-load)

<a id="api-save-1"></a>

##### save()

```ts
save(streamId, state): Promise<void>;
```

Defined in: [src/stream/postgres-store.ts:51](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L51)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `streamId` | `string` |
| `state` | [`AuditStreamState`](#api-auditstreamstate) |

###### Returns

`Promise`\<`void`\>

###### Implementation of

[`AuditStreamCheckpointStore`](#api-auditstreamcheckpointstore).[`save`](#api-save)

<a id="api-write-1"></a>

##### write()

```ts
write(deadLetter): Promise<void>;
```

Defined in: [src/stream/postgres-store.ts:65](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L65)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `deadLetter` | [`AuditStreamDeadLetter`](#api-auditstreamdeadletter) |

###### Returns

`Promise`\<`void`\>

###### Implementation of

[`AuditStreamDeadLetterStore`](#api-auditstreamdeadletterstore).[`write`](#api-write)

***

<a id="api-splunkauditstreamsink"></a>

### SplunkAuditStreamSink

Defined in: [src/stream/provider-sinks.ts:66](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L66)

#### Implements

- [`AuditStreamSink`](#api-auditstreamsink)

#### Constructors

<a id="api-constructor-12"></a>

##### Constructor

```ts
new SplunkAuditStreamSink(options): SplunkAuditStreamSink;
```

Defined in: [src/stream/provider-sinks.ts:69](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L69)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`SplunkAuditStreamSinkOptions`](#api-splunkauditstreamsinkoptions) |

###### Returns

[`SplunkAuditStreamSink`](#api-splunkauditstreamsink)

#### Methods

<a id="api-deliver-4"></a>

##### deliver()

```ts
deliver(entries, context): Promise<void>;
```

Defined in: [src/stream/provider-sinks.ts:92](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L92)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `entries` | readonly [`AuditEntry`](#api-auditentry)[] |
| `context` | [`AuditStreamBatchContext`](#api-auditstreambatchcontext) |

###### Returns

`Promise`\<`void`\>

###### Implementation of

[`AuditStreamSink`](#api-auditstreamsink).[`deliver`](#api-deliver)

## Interfaces

<a id="api-auditactor"></a>

### AuditActor

Defined in: [src/interfaces/actor.interface.ts:1](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/actor.interface.ts#L1)

#### Properties

<a id="api-id"></a>

##### id

```ts
id: string | null;
```

Defined in: [src/interfaces/actor.interface.ts:2](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/actor.interface.ts#L2)

<a id="api-ip"></a>

##### ip?

```ts
optional ip?: string;
```

Defined in: [src/interfaces/actor.interface.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/actor.interface.ts#L4)

<a id="api-type"></a>

##### type

```ts
type: "user" | "system" | "api_key";
```

Defined in: [src/interfaces/actor.interface.ts:3](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/actor.interface.ts#L3)

***

<a id="api-auditcapabilities"></a>

### AuditCapabilities

Defined in: [src/prisma/audit-extension/audit-types.ts:7](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L7)

#### Properties

<a id="api-atomiclifecycle"></a>

##### atomicLifecycle

```ts
readonly atomicLifecycle: boolean;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:9](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L9)

<a id="api-consistency"></a>

##### consistency

```ts
readonly consistency: AuditConsistency;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:8](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L8)

***

<a id="api-auditcapabilitymethods"></a>

### AuditCapabilityMethods

Defined in: [src/prisma/audit-extension/audit-types.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L12)

#### Methods

<a id="api-getauditcapabilities"></a>

##### getAuditCapabilities()

```ts
getAuditCapabilities(): AuditCapabilities;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:13](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L13)

###### Returns

[`AuditCapabilities`](#api-auditcapabilities)

***

<a id="api-auditconfig"></a>

### AuditConfig

Defined in: [src/define-audit-config.ts:58](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L58)

#### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` *extends* [`AuditExtensionOptions`](#api-auditextensionoptions) \| `undefined` | [`AuditExtensionOptions`](#api-auditextensionoptions) \| `undefined` |

#### Properties

<a id="api-extensionoptions"></a>

##### extensionOptions

```ts
extensionOptions: T;
```

Defined in: [src/define-audit-config.ts:60](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L60)

<a id="api-moduleoptions"></a>

##### moduleOptions

```ts
moduleOptions: Omit<AuditLogModuleOptions, "prisma">;
```

Defined in: [src/define-audit-config.ts:59](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L59)

<a id="api-partitionoptions"></a>

##### partitionOptions

```ts
partitionOptions: Pick<EnsurePartitionsOptions, "tableName" | "provider">;
```

Defined in: [src/define-audit-config.ts:62](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L62)

<a id="api-schemaoptions"></a>

##### schemaOptions

```ts
schemaOptions: AuditTableSQLOptions;
```

Defined in: [src/define-audit-config.ts:61](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L61)

***

<a id="api-auditcontextstore"></a>

### AuditContextStore

Defined in: [src/services/audit-context.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L4)

#### Properties

<a id="api-actionoverride"></a>

##### actionOverride?

```ts
optional actionOverride?: string;
```

Defined in: [src/services/audit-context.ts:7](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L7)

<a id="api-actor"></a>

##### actor

```ts
actor: AuditActor | null;
```

Defined in: [src/services/audit-context.ts:5](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L5)

<a id="api-metadata"></a>

##### metadata?

```ts
optional metadata?: Record<string, unknown>;
```

Defined in: [src/services/audit-context.ts:8](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L8)

<a id="api-noaudit"></a>

##### noAudit

```ts
noAudit: boolean;
```

Defined in: [src/services/audit-context.ts:6](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L6)

<a id="api-reason"></a>

##### reason?

```ts
optional reason?: string;
```

Defined in: [src/services/audit-context.ts:9](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L9)

***

<a id="api-auditdatabasemapping"></a>

### AuditDatabaseMapping

Defined in: [src/prisma/audit-extension/audit-types.ts:46](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L46)

#### Properties

<a id="api-primarykeycolumn"></a>

##### primaryKeyColumn?

```ts
optional primaryKeyColumn?: string;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:52](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L52)

Database column for the configured logical primary key field.

<a id="api-schema"></a>

##### schema?

```ts
optional schema?: string;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:50](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L50)

PostgreSQL schema name. Defaults to the connection's current schema.

<a id="api-tablename"></a>

##### tableName

```ts
tableName: string;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:48](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L48)

PostgreSQL table name used by the Prisma model.

***

<a id="api-auditdeliveryadapter"></a>

### AuditDeliveryAdapter

Defined in: [src/delivery/audit-delivery.ts:39](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L39)

Stage durable delivery using the supplied PostgreSQL transaction only.
Resolve after staging, not after external delivery; do not open a separate
transaction, commit the supplied transaction or perform network side effects.
Rejection rolls back the managed audit transaction. Custom adapters own their
storage atomicity and recovery contract.

#### Methods

<a id="api-enqueue"></a>

##### enqueue()

```ts
enqueue(tx, record): Promise<void>;
```

Defined in: [src/delivery/audit-delivery.ts:40](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L40)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `tx` | [`AuditDeliveryTransaction`](#api-auditdeliverytransaction) |
| `record` | [`AuditDeliveryRecord`](#api-auditdeliveryrecord) |

###### Returns

`Promise`\<`void`\>

***

<a id="api-auditdeliveryrecord"></a>

### AuditDeliveryRecord

Defined in: [src/delivery/audit-delivery.ts:18](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L18)

Versioned, immutable delivery allowlist. Metadata, changes, IP addresses and
other audit storage fields are deliberately absent. auditId is the stored
audit row ID and remains the delivery identity across Outbox retries.

#### Properties

<a id="api-action"></a>

##### action

```ts
readonly action: string;
```

Defined in: [src/delivery/audit-delivery.ts:24](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L24)

<a id="api-actorid"></a>

##### actorId

```ts
readonly actorId: string | null;
```

Defined in: [src/delivery/audit-delivery.ts:22](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L22)

<a id="api-actortype"></a>

##### actorType

```ts
readonly actorType: string;
```

Defined in: [src/delivery/audit-delivery.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L23)

<a id="api-auditid"></a>

##### auditId

```ts
readonly auditId: string;
```

Defined in: [src/delivery/audit-delivery.ts:20](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L20)

<a id="api-correlationid"></a>

##### correlationId

```ts
readonly correlationId: string | null;
```

Defined in: [src/delivery/audit-delivery.ts:29](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L29)

<a id="api-result"></a>

##### result

```ts
readonly result: "success" | "failure";
```

Defined in: [src/delivery/audit-delivery.ts:28](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L28)

<a id="api-schemaversion"></a>

##### schemaVersion

```ts
readonly schemaVersion: 1;
```

Defined in: [src/delivery/audit-delivery.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L19)

<a id="api-source"></a>

##### source

```ts
readonly source: "auto" | "manual";
```

Defined in: [src/delivery/audit-delivery.ts:27](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L27)

<a id="api-targetid"></a>

##### targetId

```ts
readonly targetId: string | null;
```

Defined in: [src/delivery/audit-delivery.ts:26](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L26)

<a id="api-targettype"></a>

##### targetType

```ts
readonly targetType: string | null;
```

Defined in: [src/delivery/audit-delivery.ts:25](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L25)

<a id="api-tenantid"></a>

##### tenantId

```ts
readonly tenantId: string | null;
```

Defined in: [src/delivery/audit-delivery.ts:21](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L21)

***

<a id="api-auditdeliverytransaction"></a>

### AuditDeliveryTransaction

Defined in: [src/delivery/audit-delivery.ts:6](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L6)

The transaction already containing the business change and audit INSERT.

#### Methods

<a id="api-executeraw"></a>

##### $executeRaw()

```ts
$executeRaw(query, ...values): Promise<number>;
```

Defined in: [src/delivery/audit-delivery.ts:7](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L7)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `query` | `TemplateStringsArray` |
| ...`values` | `unknown`[] |

###### Returns

`Promise`\<`number`\>

<a id="api-executerawunsafe"></a>

##### $executeRawUnsafe()?

```ts
optional $executeRawUnsafe(query, ...values): Promise<number>;
```

Defined in: [src/delivery/audit-delivery.ts:8](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L8)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `query` | `string` |
| ...`values` | `unknown`[] |

###### Returns

`Promise`\<`number`\>

<a id="api-queryraw"></a>

##### $queryRaw()

```ts
$queryRaw<T>(query, ...values): Promise<T>;
```

Defined in: [src/delivery/audit-delivery.ts:9](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L9)

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` | `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `query` | `TemplateStringsArray` |
| ...`values` | `unknown`[] |

###### Returns

`Promise`\<`T`\>

<a id="api-queryrawunsafe"></a>

##### $queryRawUnsafe()?

```ts
optional $queryRawUnsafe<T>(query, ...values): Promise<T>;
```

Defined in: [src/delivery/audit-delivery.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/audit-delivery.ts#L10)

###### Type Parameters

| Type Parameter | Default type |
| ------ | ------ |
| `T` | `unknown` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `query` | `string` |
| ...`values` | `unknown`[] |

###### Returns

`Promise`\<`T`\>

***

<a id="api-auditentry"></a>

### AuditEntry

Defined in: [src/interfaces/audit-entry.interface.ts:1](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L1)

#### Properties

<a id="api-action-1"></a>

##### action

```ts
action: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:7](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L7)

<a id="api-actorid-1"></a>

##### actorId

```ts
actorId: string | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L4)

<a id="api-actorip"></a>

##### actorIp

```ts
actorIp: string | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:6](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L6)

<a id="api-actortype-1"></a>

##### actorType

```ts
actorType: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:5](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L5)

<a id="api-changes"></a>

##### changes

```ts
changes:
  | Record<string, {
  after?: unknown;
  before?: unknown;
}>
  | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:11](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L11)

<a id="api-createdat"></a>

##### createdAt

```ts
createdAt: Date;
```

Defined in: [src/interfaces/audit-entry.interface.ts:14](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L14)

<a id="api-id-1"></a>

##### id

```ts
id: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:2](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L2)

<a id="api-metadata-1"></a>

##### metadata

```ts
metadata: Record<string, unknown> | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L12)

<a id="api-result-1"></a>

##### result

```ts
result: "success" | "failure";
```

Defined in: [src/interfaces/audit-entry.interface.ts:13](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L13)

<a id="api-source-1"></a>

##### source

```ts
source: "auto" | "manual";
```

Defined in: [src/interfaces/audit-entry.interface.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L10)

<a id="api-targetid-1"></a>

##### targetId

```ts
targetId: string | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:9](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L9)

<a id="api-targettype-1"></a>

##### targetType

```ts
targetType: string | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:8](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L8)

<a id="api-tenantid-1"></a>

##### tenantId

```ts
tenantId: string | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:3](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L3)

***

<a id="api-auditerrorcontext"></a>

### AuditErrorContext

Defined in: [src/interfaces/audit-shared-options.interface.ts:31](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L31)

#### Properties

<a id="api-action-2"></a>

##### action?

```ts
optional action?: string;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:38](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L38)

<a id="api-code"></a>

##### code?

```ts
optional code?: AuditErrorCode;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:33](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L33)

<a id="api-durationms"></a>

##### durationMs?

```ts
optional durationMs?: number;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:35](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L35)

<a id="api-model"></a>

##### model?

```ts
optional model?: string;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:36](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L36)

<a id="api-operation"></a>

##### operation?

```ts
optional operation?: string;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:37](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L37)

<a id="api-phase"></a>

##### phase

```ts
phase: AuditErrorPhase;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:32](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L32)

<a id="api-provider"></a>

##### provider?

```ts
optional provider?: AuditDatabaseProvider;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:34](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L34)

<a id="api-targetid-2"></a>

##### targetId?

```ts
optional targetId?: string | null;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:39](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L39)

<a id="api-tenantid-2"></a>

##### tenantId?

```ts
optional tenantId?: string | null;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:40](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L40)

***

<a id="api-auditextensionoptions"></a>

### AuditExtensionOptions

Defined in: [src/prisma/audit-extension/audit-types.ts:55](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L55)

Options shared by the Nest module and Prisma extension.
Runtime merging is intentionally not performed; pass the same object to both
call sites or use defineAuditConfig() when both paths should share behavior.

#### Extends

- [`AuditSharedOptions`](#api-auditsharedoptions)

#### Properties

<a id="api-actorrequired"></a>

##### actorRequired?

```ts
optional actorRequired?: boolean;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:71](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L71)

Require a non-blank string actor ID for audit writes. Defaults to false.

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`actorRequired`](#api-actorrequired-2)

<a id="api-batchoverflow"></a>

##### batchOverflow?

```ts
optional batchOverflow?: AuditBatchOverflow;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:81](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L81)

Behavior when deleteMany matches more than maxBatchRecords. Defaults to
reject. Summary overflow is available only in best-effort mode.

<a id="api-consistency-1"></a>

##### consistency

```ts
consistency: AuditConsistency;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:60](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L60)

`atomic-required` rejects tracked writes outside withAuditTransaction().
`best-effort` preserves the legacy non-atomic behavior.

<a id="api-databasemapping"></a>

##### databaseMapping?

```ts
optional databaseMapping?: Record<string, AuditDatabaseMapping>;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:72](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L72)

Database identifiers used for atomic row locks. Required for models that
use Prisma mapping attributes when the generated Prisma namespace does
not expose public DMMF mapping metadata.

<a id="api-delivery"></a>

##### delivery?

```ts
optional delivery?: AuditDeliveryAdapter;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:69](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L69)

Stage allowlisted audit events in the same PostgreSQL transaction. Requires
withManualTransaction() or atomic-required tracking; standalone/manual
external writes, best-effort tracking and SQL Server are unsupported.

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`delivery`](#api-delivery-2)

<a id="api-ignoredmodels"></a>

##### ignoredModels?

```ts
optional ignoredModels?: string[];
```

Defined in: [src/prisma/audit-extension/audit-types.ts:62](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L62)

<a id="api-ignoretimestamponlyupdates"></a>

##### ignoreTimestampOnlyUpdates?

```ts
optional ignoreTimestampOnlyUpdates?: boolean;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:83](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L83)

<a id="api-logfailures"></a>

##### logFailures?

```ts
optional logFailures?: boolean;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:82](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L82)

<a id="api-logger"></a>

##### logger?

```ts
optional logger?: AuditLogger;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:76](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L76)

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`logger`](#api-logger-2)

<a id="api-maxbatchrecords"></a>

##### maxBatchRecords?

```ts
optional maxBatchRecords?: number;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:76](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L76)

Maximum records that deleteMany may audit individually. Defaults to 1000.

<a id="api-onauditerror"></a>

##### onAuditError?

```ts
optional onAuditError?: (error, ctx) => unknown;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:75](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L75)

Return values are ignored; returned thenable rejections are safely observed.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `unknown` |
| `ctx` | [`AuditErrorContext`](#api-auditerrorcontext) |

###### Returns

`unknown`

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`onAuditError`](#api-onauditerror-2)

<a id="api-primarykey"></a>

##### primaryKey?

```ts
optional primaryKey?: Record<string, string>;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:66](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L66)

Map of model name to primary key field name. Defaults to 'id'.

<a id="api-prismamodule"></a>

##### prismaModule?

```ts
optional prismaModule?: PrismaModuleLike;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:84](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L84)

<a id="api-provider-1"></a>

##### provider?

```ts
optional provider?: AuditDatabaseProvider;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:62](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L62)

Defaults to PostgreSQL. SQL Server currently supports manual logging only.

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`provider`](#api-provider-5)

<a id="api-sensitivefields"></a>

##### sensitiveFields?

```ts
optional sensitiveFields?: string[];
```

Defined in: [src/prisma/audit-extension/audit-types.ts:63](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L63)

<a id="api-sensitivefieldsbymodel"></a>

##### sensitiveFieldsByModel?

```ts
optional sensitiveFieldsByModel?: Record<string, string[]>;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:64](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L64)

<a id="api-tablename-1"></a>

##### tableName?

```ts
optional tableName?: string;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:63](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L63)

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`tableName`](#api-tablename-3)

<a id="api-tenantrequired"></a>

##### tenantRequired?

```ts
optional tenantRequired?: boolean;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:72](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L72)

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`tenantRequired`](#api-tenantrequired-2)

<a id="api-tenantresolver"></a>

##### tenantResolver?

```ts
optional tenantResolver?: () => string | null;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:73](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L73)

###### Returns

`string` \| `null`

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`tenantResolver`](#api-tenantresolver-2)

<a id="api-trackedmodels"></a>

##### trackedModels?

```ts
optional trackedModels?: string[];
```

Defined in: [src/prisma/audit-extension/audit-types.ts:61](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L61)

***

<a id="api-auditgetbyidoptions"></a>

### AuditGetByIdOptions

Defined in: [src/interfaces/audit-entry.interface.ts:42](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L42)

#### Properties

<a id="api-alltenants"></a>

##### allTenants?

```ts
optional allTenants?: boolean;
```

Defined in: [src/interfaces/audit-entry.interface.ts:44](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L44)

<a id="api-tenantid-3"></a>

##### tenantId?

```ts
optional tenantId?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:43](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L43)

***

<a id="api-auditlifecycleinput"></a>

### AuditLifecycleInput

Defined in: [src/prisma/audit-extension/audit-types.ts:37](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L37)

#### Properties

<a id="api-action-3"></a>

##### action

```ts
action: string;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:39](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L39)

Deterministic lifecycle action, for example `User.softDeleted`.

<a id="api-metadata-2"></a>

##### metadata?

```ts
optional metadata?: Record<string, unknown>;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:41](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L41)

Metadata merged into the ambient audit context for this mutation.

<a id="api-suppressouteroperation"></a>

##### suppressOuterOperation?

```ts
optional suppressOuterOperation?: {
  model: string;
  operation: "delete" | "deleteMany";
};
```

Defined in: [src/prisma/audit-extension/audit-types.ts:43](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L43)

Internal extension-composition signal for a rewritten outer operation.

###### model

```ts
model: string;
```

###### operation

```ts
operation: "delete" | "deleteMany";
```

***

<a id="api-auditlogger"></a>

### AuditLogger

Defined in: [src/interfaces/audit-shared-options.interface.ts:5](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L5)

Minimal logger compatible with console and NestJS LoggerService.

#### Methods

<a id="api-error"></a>

##### error()

```ts
error(message): void;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:7](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L7)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `message` | `string` |

###### Returns

`void`

<a id="api-warn"></a>

##### warn()

```ts
warn(message): void;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:6](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L6)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `message` | `string` |

###### Returns

`void`

***

<a id="api-auditlogmoduleasyncoptions"></a>

### AuditLogModuleAsyncOptions

Defined in: [src/interfaces/audit-log-options.interface.ts:35](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L35)

#### Extends

- `Pick`\<`ModuleMetadata`, `"imports"`\>

#### Properties

<a id="api-imports"></a>

##### imports?

```ts
optional imports?: (
  | DynamicModule
  | Type<any>
  | Promise<DynamicModule>
  | ForwardReference<any>)[];
```

Defined in: node\_modules/@nestjs/common/interfaces/modules/module-metadata.interface.d.ts:18

Optional list of imported modules that export the providers which are
required in this module.

###### Inherited from

```ts
Pick.imports
```

<a id="api-inject"></a>

##### inject?

```ts
optional inject?: any[];
```

Defined in: [src/interfaces/audit-log-options.interface.ts:40](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L40)

<a id="api-usefactory"></a>

##### useFactory

```ts
useFactory: (...args) =>
  | AuditLogModuleOptions
| Promise<AuditLogModuleOptions>;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:37](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L37)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`args` | `any`[] |

###### Returns

  \| [`AuditLogModuleOptions`](#api-auditlogmoduleoptions)
  \| `Promise`\<[`AuditLogModuleOptions`](#api-auditlogmoduleoptions)\>

***

<a id="api-auditlogmoduleoptions"></a>

### AuditLogModuleOptions

Defined in: [src/interfaces/audit-log-options.interface.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L10)

Options shared by the Nest module and Prisma extension.
Runtime merging is intentionally not performed; pass the same object to both
call sites or use defineAuditConfig() when both paths should share behavior.

#### Extends

- [`AuditSharedOptions`](#api-auditsharedoptions)

#### Properties

<a id="api-actorextractionstage"></a>

##### actorExtractionStage?

```ts
optional actorExtractionStage?: "middleware" | "interceptor";
```

Defined in: [src/interfaces/audit-log-options.interface.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L19)

When to invoke actorExtractor (once per request). Defaults to middleware.
Choose interceptor when an authentication guard populates req.user.
Interceptor extraction requires AuditInterceptor and runs after guards;
writes inside guards therefore do not yet have an extracted actor.

<a id="api-actorextractor-1"></a>

##### actorExtractor

```ts
actorExtractor: ActorExtractor;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L12)

<a id="api-actorrequired-1"></a>

##### actorRequired?

```ts
optional actorRequired?: boolean;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:71](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L71)

Require a non-blank string actor ID for audit writes. Defaults to false.

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`actorRequired`](#api-actorrequired-2)

<a id="api-correlationidgetter"></a>

##### correlationIdGetter?

```ts
optional correlationIdGetter?: (req) => string | undefined;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:26](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L26)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `req` | `any` |

###### Returns

`string` \| `undefined`

<a id="api-correlationidheader"></a>

##### correlationIdHeader?

```ts
optional correlationIdHeader?: string;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:25](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L25)

<a id="api-delivery-1"></a>

##### delivery?

```ts
optional delivery?: AuditDeliveryAdapter;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:69](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L69)

Stage allowlisted audit events in the same PostgreSQL transaction. Requires
withManualTransaction() or atomic-required tracking; standalone/manual
external writes, best-effort tracking and SQL Server are unsupported.

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`delivery`](#api-delivery-2)

<a id="api-excluderoutes"></a>

##### excludeRoutes?

```ts
optional excludeRoutes?: RouteInfo[];
```

Defined in: [src/interfaces/audit-log-options.interface.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L23)

<a id="api-logger-1"></a>

##### logger?

```ts
optional logger?: AuditLogger;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:76](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L76)

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`logger`](#api-logger-2)

<a id="api-maxmetadatabytes"></a>

##### maxMetadataBytes?

```ts
optional maxMetadataBytes?: number;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:30](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L30)

Maximum UTF-8 bytes of serialized, redacted manual metadata; never truncates.

<a id="api-onauditerror-1"></a>

##### onAuditError?

```ts
optional onAuditError?: (error, ctx) => unknown;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:75](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L75)

Return values are ignored; returned thenable rejections are safely observed.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `unknown` |
| `ctx` | [`AuditErrorContext`](#api-auditerrorcontext) |

###### Returns

`unknown`

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`onAuditError`](#api-onauditerror-2)

<a id="api-onauditoperation"></a>

##### onAuditOperation?

```ts
optional onAuditOperation?: (event) => unknown;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:32](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L32)

Optional manual-operation timings; observer failures never affect the operation.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `event` | [`AuditOperationEvent`](#api-auditoperationevent) |

###### Returns

`unknown`

<a id="api-prisma"></a>

##### prisma

```ts
prisma: any;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:11](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L11)

<a id="api-prismamodule-1"></a>

##### prismaModule?

```ts
optional prismaModule?: PrismaModuleLike;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:20](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L20)

<a id="api-provider-2"></a>

##### provider?

```ts
optional provider?: AuditDatabaseProvider;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:62](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L62)

Defaults to PostgreSQL. SQL Server currently supports manual logging only.

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`provider`](#api-provider-5)

<a id="api-registerglobalinterceptor"></a>

##### registerGlobalInterceptor?

```ts
optional registerGlobalInterceptor?: boolean;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:24](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L24)

<a id="api-sensitivefields-1"></a>

##### sensitiveFields?

```ts
optional sensitiveFields?: string[];
```

Defined in: [src/interfaces/audit-log-options.interface.ts:21](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L21)

<a id="api-sensitivefieldsbymodel-1"></a>

##### sensitiveFieldsByModel?

```ts
optional sensitiveFieldsByModel?: Record<string, string[]>;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:22](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L22)

<a id="api-strictmanualvalidation"></a>

##### strictManualValidation?

```ts
optional strictManualValidation?: boolean;
```

Defined in: [src/interfaces/audit-log-options.interface.ts:28](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-log-options.interface.ts#L28)

Opt-in validation of manual event fields, identities and lossless JSON inputs.

<a id="api-tablename-2"></a>

##### tableName?

```ts
optional tableName?: string;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:63](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L63)

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`tableName`](#api-tablename-3)

<a id="api-tenantrequired-1"></a>

##### tenantRequired?

```ts
optional tenantRequired?: boolean;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:72](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L72)

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`tenantRequired`](#api-tenantrequired-2)

<a id="api-tenantresolver-1"></a>

##### tenantResolver?

```ts
optional tenantResolver?: () => string | null;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:73](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L73)

###### Returns

`string` \| `null`

###### Inherited from

[`AuditSharedOptions`](#api-auditsharedoptions).[`tenantResolver`](#api-tenantresolver-2)

***

<a id="api-auditobjectstorageclient"></a>

### AuditObjectStorageClient

Defined in: [src/stream/provider-sinks.ts:105](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L105)

#### Methods

<a id="api-putobject"></a>

##### putObject()

```ts
putObject(input): Promise<void>;
```

Defined in: [src/stream/provider-sinks.ts:106](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L106)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`AuditObjectStoragePutInput`](#api-auditobjectstorageputinput) |

###### Returns

`Promise`\<`void`\>

***

<a id="api-auditobjectstorageputinput"></a>

### AuditObjectStoragePutInput

Defined in: [src/stream/provider-sinks.ts:97](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L97)

#### Properties

<a id="api-body"></a>

##### body

```ts
body: string;
```

Defined in: [src/stream/provider-sinks.ts:99](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L99)

<a id="api-contenttype"></a>

##### contentType

```ts
contentType: string;
```

Defined in: [src/stream/provider-sinks.ts:100](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L100)

<a id="api-ifnonematch"></a>

##### ifNoneMatch

```ts
ifNoneMatch: "*";
```

Defined in: [src/stream/provider-sinks.ts:101](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L101)

<a id="api-key"></a>

##### key

```ts
key: string;
```

Defined in: [src/stream/provider-sinks.ts:98](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L98)

<a id="api-metadata-3"></a>

##### metadata

```ts
metadata: Record<string, string>;
```

Defined in: [src/stream/provider-sinks.ts:102](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L102)

***

<a id="api-auditoperationevent"></a>

### AuditOperationEvent

Defined in: [src/interfaces/audit-shared-options.interface.ts:44](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L44)

No event payload, identifiers or raw errors are included in operation telemetry.

#### Properties

<a id="api-code-2"></a>

##### code?

```ts
readonly optional code?: AuditErrorCode;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:52](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L52)

<a id="api-durationms-1"></a>

##### durationMs

```ts
readonly durationMs: number;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:48](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L48)

<a id="api-operation-1"></a>

##### operation

```ts
readonly operation: "log" | "transaction";
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:46](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L46)

<a id="api-phase-1"></a>

##### phase?

```ts
readonly optional phase?: AuditErrorPhase;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:51](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L51)

<a id="api-provider-3"></a>

##### provider

```ts
readonly provider: AuditDatabaseProvider;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:45](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L45)

<a id="api-status"></a>

##### status

```ts
readonly status: "success" | "failure";
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:47](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L47)

<a id="api-transaction"></a>

##### transaction

```ts
readonly transaction: "external" | "standalone" | "managed";
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:50](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L50)

A successful external log is an INSERT completion, not a commit notification.

***

<a id="api-auditoutboxemitter"></a>

### AuditOutboxEmitter

Defined in: [src/delivery/outbox-audit-delivery.ts:25](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L25)

Compatible with an application's @nestarc/outbox OutboxEmitter instance.

#### Methods

<a id="api-emit"></a>

##### emit()

```ts
emit(
   tx,
   event,
options): Promise<void>;
```

Defined in: [src/delivery/outbox-audit-delivery.ts:26](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L26)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `tx` | [`AuditDeliveryTransaction`](#api-auditdeliverytransaction) |
| `event` | [`AuditOutboxEvent`](#api-auditoutboxevent) |
| `options` | [`AuditOutboxEmitOptions`](#api-auditoutboxemitoptions) |

###### Returns

`Promise`\<`void`\>

***

<a id="api-auditoutboxevent"></a>

### AuditOutboxEvent

Defined in: [src/delivery/outbox-audit-delivery.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L12)

Structural OutboxEvent contract; no runtime Outbox dependency is required.

#### Methods

<a id="api-geteventtype"></a>

##### getEventType()

```ts
getEventType(): string;
```

Defined in: [src/delivery/outbox-audit-delivery.ts:13](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L13)

###### Returns

`string`

<a id="api-topayload"></a>

##### toPayload()

```ts
toPayload(): Record<string, unknown>;
```

Defined in: [src/delivery/outbox-audit-delivery.ts:14](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L14)

###### Returns

`Record`\<`string`, `unknown`\>

***

<a id="api-auditpruneoptions"></a>

### AuditPruneOptions

Defined in: [src/services/audit.service.ts:41](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L41)

#### Properties

<a id="api-client"></a>

##### client?

```ts
optional client?: any;
```

Defined in: [src/services/audit.service.ts:45](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L45)

<a id="api-dryrun"></a>

##### dryRun?

```ts
optional dryRun?: boolean;
```

Defined in: [src/services/audit.service.ts:44](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L44)

<a id="api-maxwaitms"></a>

##### maxWaitMs?

```ts
optional maxWaitMs?: number;
```

Defined in: [src/services/audit.service.ts:47](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L47)

<a id="api-mode"></a>

##### mode?

```ts
optional mode?: "drop" | "detach";
```

Defined in: [src/services/audit.service.ts:43](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L43)

<a id="api-olderthan"></a>

##### olderThan

```ts
olderThan: Date;
```

Defined in: [src/services/audit.service.ts:42](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L42)

<a id="api-requiredcheckpoints"></a>

##### requiredCheckpoints?

```ts
optional requiredCheckpoints?: readonly string[];
```

Defined in: [src/services/audit.service.ts:52](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L52)

Last ACKed checkpoints for every required stream. Pruning is rejected when
it would pass any checkpoint and remove entries that stream has not ACKed.

<a id="api-timeoutms"></a>

##### timeoutMs?

```ts
optional timeoutMs?: number;
```

Defined in: [src/services/audit.service.ts:46](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L46)

***

<a id="api-auditpruneresult"></a>

### AuditPruneResult

Defined in: [src/services/audit.service.ts:55](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L55)

#### Properties

<a id="api-deletedrows"></a>

##### deletedRows

```ts
deletedRows: number | null;
```

Defined in: [src/services/audit.service.ts:59](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L59)

<a id="api-dryrun-1"></a>

##### dryRun

```ts
dryRun: boolean;
```

Defined in: [src/services/audit.service.ts:60](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L60)

<a id="api-layout"></a>

##### layout

```ts
layout: "partitioned" | "flat";
```

Defined in: [src/services/audit.service.ts:56](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L56)

<a id="api-mode-1"></a>

##### mode

```ts
mode: "drop" | "detach" | "delete";
```

Defined in: [src/services/audit.service.ts:57](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L57)

<a id="api-prunedpartitions"></a>

##### prunedPartitions

```ts
prunedPartitions: string[];
```

Defined in: [src/services/audit.service.ts:58](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L58)

***

<a id="api-auditqueryoptions"></a>

### AuditQueryOptions

Defined in: [src/interfaces/audit-entry.interface.ts:17](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L17)

#### Properties

<a id="api-action-4"></a>

##### action?

```ts
optional action?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:20](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L20)

<a id="api-actorid-2"></a>

##### actorId?

```ts
optional actorId?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:18](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L18)

<a id="api-actortype-2"></a>

##### actorType?

```ts
optional actorType?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L19)

<a id="api-alltenants-1"></a>

##### allTenants?

```ts
optional allTenants?: boolean;
```

Defined in: [src/interfaces/audit-entry.interface.ts:30](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L30)

<a id="api-cursor"></a>

##### cursor?

```ts
optional cursor?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:31](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L31)

<a id="api-from"></a>

##### from?

```ts
optional from?: Date;
```

Defined in: [src/interfaces/audit-entry.interface.ts:25](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L25)

<a id="api-includetotal"></a>

##### includeTotal?

```ts
optional includeTotal?: boolean;
```

Defined in: [src/interfaces/audit-entry.interface.ts:32](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L32)

<a id="api-limit"></a>

##### limit?

```ts
optional limit?: number;
```

Defined in: [src/interfaces/audit-entry.interface.ts:27](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L27)

<a id="api-offset"></a>

##### offset?

```ts
optional offset?: number;
```

Defined in: [src/interfaces/audit-entry.interface.ts:28](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L28)

<a id="api-result-2"></a>

##### result?

```ts
optional result?: "success" | "failure";
```

Defined in: [src/interfaces/audit-entry.interface.ts:24](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L24)

<a id="api-source-2"></a>

##### source?

```ts
optional source?: "auto" | "manual";
```

Defined in: [src/interfaces/audit-entry.interface.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L23)

<a id="api-targetid-3"></a>

##### targetId?

```ts
optional targetId?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:22](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L22)

<a id="api-targettype-2"></a>

##### targetType?

```ts
optional targetType?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:21](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L21)

<a id="api-tenantid-4"></a>

##### tenantId?

```ts
optional tenantId?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:29](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L29)

<a id="api-to"></a>

##### to?

```ts
optional to?: Date;
```

Defined in: [src/interfaces/audit-entry.interface.ts:26](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L26)

***

<a id="api-auditqueryresult"></a>

### AuditQueryResult

Defined in: [src/interfaces/audit-entry.interface.ts:35](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L35)

#### Properties

<a id="api-entries"></a>

##### entries

```ts
entries: AuditEntry[];
```

Defined in: [src/interfaces/audit-entry.interface.ts:36](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L36)

<a id="api-hasmore"></a>

##### hasMore

```ts
hasMore: boolean;
```

Defined in: [src/interfaces/audit-entry.interface.ts:39](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L39)

<a id="api-nextcursor"></a>

##### nextCursor

```ts
nextCursor: string | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:38](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L38)

<a id="api-total"></a>

##### total?

```ts
optional total?: number;
```

Defined in: [src/interfaces/audit-entry.interface.ts:37](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L37)

***

<a id="api-auditscanpage"></a>

### AuditScanPage

Defined in: [src/interfaces/audit-entry.interface.ts:64](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L64)

#### Properties

<a id="api-checkpoint"></a>

##### checkpoint

```ts
checkpoint: string | null;
```

Defined in: [src/interfaces/audit-entry.interface.ts:66](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L66)

<a id="api-entries-1"></a>

##### entries

```ts
entries: AuditEntry[];
```

Defined in: [src/interfaces/audit-entry.interface.ts:65](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L65)

<a id="api-highwatermark"></a>

##### highWatermark

```ts
highWatermark: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:67](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L67)

***

<a id="api-auditservicecapabilities"></a>

### AuditServiceCapabilities

Defined in: [src/services/audit.service.ts:63](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L63)

#### Properties

<a id="api-automatictracking"></a>

##### automaticTracking

```ts
readonly automaticTracking: boolean;
```

Defined in: [src/services/audit.service.ts:67](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L67)

<a id="api-exportcsv-1"></a>

##### exportCsv

```ts
readonly exportCsv: boolean;
```

Defined in: [src/services/audit.service.ts:70](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L70)

<a id="api-manuallogging"></a>

##### manualLogging

```ts
readonly manualLogging: true;
```

Defined in: [src/services/audit.service.ts:65](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L65)

<a id="api-manualtransactions"></a>

##### manualTransactions

```ts
readonly manualTransactions: true;
```

Defined in: [src/services/audit.service.ts:66](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L66)

<a id="api-provider-4"></a>

##### provider

```ts
readonly provider: AuditDatabaseProvider;
```

Defined in: [src/services/audit.service.ts:64](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L64)

<a id="api-query-1"></a>

##### query

```ts
readonly query: true;
```

Defined in: [src/services/audit.service.ts:68](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L68)

<a id="api-readindexes"></a>

##### readIndexes

```ts
readonly readIndexes: boolean;
```

Defined in: [src/services/audit.service.ts:73](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L73)

<a id="api-retention"></a>

##### retention

```ts
readonly retention: boolean;
```

Defined in: [src/services/audit.service.ts:71](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L71)

<a id="api-scan-1"></a>

##### scan

```ts
readonly scan: boolean;
```

Defined in: [src/services/audit.service.ts:69](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L69)

<a id="api-schemainspection"></a>

##### schemaInspection

```ts
readonly schemaInspection: boolean;
```

Defined in: [src/services/audit.service.ts:72](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit.service.ts#L72)

***

<a id="api-auditsharedoptions"></a>

### AuditSharedOptions

Defined in: [src/interfaces/audit-shared-options.interface.ts:60](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L60)

Options shared by the Nest module and Prisma extension.
Runtime merging is intentionally not performed; pass the same object to both
call sites or use defineAuditConfig() when both paths should share behavior.

#### Extended by

- [`AuditExtensionOptions`](#api-auditextensionoptions)
- [`AuditLogModuleOptions`](#api-auditlogmoduleoptions)

#### Properties

<a id="api-actorrequired-2"></a>

##### actorRequired?

```ts
optional actorRequired?: boolean;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:71](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L71)

Require a non-blank string actor ID for audit writes. Defaults to false.

<a id="api-delivery-2"></a>

##### delivery?

```ts
optional delivery?: AuditDeliveryAdapter;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:69](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L69)

Stage allowlisted audit events in the same PostgreSQL transaction. Requires
withManualTransaction() or atomic-required tracking; standalone/manual
external writes, best-effort tracking and SQL Server are unsupported.

<a id="api-logger-2"></a>

##### logger?

```ts
optional logger?: AuditLogger;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:76](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L76)

<a id="api-onauditerror-2"></a>

##### onAuditError?

```ts
optional onAuditError?: (error, ctx) => unknown;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:75](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L75)

Return values are ignored; returned thenable rejections are safely observed.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `unknown` |
| `ctx` | [`AuditErrorContext`](#api-auditerrorcontext) |

###### Returns

`unknown`

<a id="api-provider-5"></a>

##### provider?

```ts
optional provider?: AuditDatabaseProvider;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:62](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L62)

Defaults to PostgreSQL. SQL Server currently supports manual logging only.

<a id="api-tablename-3"></a>

##### tableName?

```ts
optional tableName?: string;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:63](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L63)

<a id="api-tenantrequired-2"></a>

##### tenantRequired?

```ts
optional tenantRequired?: boolean;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:72](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L72)

<a id="api-tenantresolver-2"></a>

##### tenantResolver?

```ts
optional tenantResolver?: () => string | null;
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:73](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L73)

###### Returns

`string` \| `null`

***

<a id="api-auditstreambatchcontext"></a>

### AuditStreamBatchContext

Defined in: [src/stream/audit-stream.ts:14](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L14)

#### Properties

<a id="api-attempt"></a>

##### attempt

```ts
attempt: number;
```

Defined in: [src/stream/audit-stream.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L19)

<a id="api-batchid"></a>

##### batchId

```ts
batchId: string;
```

Defined in: [src/stream/audit-stream.ts:16](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L16)

<a id="api-checkpoint-1"></a>

##### checkpoint

```ts
checkpoint: string;
```

Defined in: [src/stream/audit-stream.ts:17](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L17)

<a id="api-highwatermark-1"></a>

##### highWatermark

```ts
highWatermark: string;
```

Defined in: [src/stream/audit-stream.ts:18](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L18)

<a id="api-streamid"></a>

##### streamId

```ts
streamId: string;
```

Defined in: [src/stream/audit-stream.ts:15](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L15)

***

<a id="api-auditstreamcheckpointstore"></a>

### AuditStreamCheckpointStore

Defined in: [src/stream/audit-stream.ts:9](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L9)

#### Methods

<a id="api-load"></a>

##### load()

```ts
load(streamId): Promise<AuditStreamState | null>;
```

Defined in: [src/stream/audit-stream.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L10)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `streamId` | `string` |

###### Returns

`Promise`\<[`AuditStreamState`](#api-auditstreamstate) \| `null`\>

<a id="api-save"></a>

##### save()

```ts
save(streamId, state): Promise<void>;
```

Defined in: [src/stream/audit-stream.ts:11](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L11)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `streamId` | `string` |
| `state` | [`AuditStreamState`](#api-auditstreamstate) |

###### Returns

`Promise`\<`void`\>

***

<a id="api-auditstreamdeadletter"></a>

### AuditStreamDeadLetter

Defined in: [src/stream/audit-stream.ts:29](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L29)

#### Properties

<a id="api-batchid-1"></a>

##### batchId

```ts
batchId: string;
```

Defined in: [src/stream/audit-stream.ts:31](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L31)

<a id="api-checkpoint-2"></a>

##### checkpoint

```ts
checkpoint: string;
```

Defined in: [src/stream/audit-stream.ts:32](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L32)

<a id="api-entries-2"></a>

##### entries

```ts
entries: readonly AuditEntry[];
```

Defined in: [src/stream/audit-stream.ts:34](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L34)

<a id="api-error-1"></a>

##### error

```ts
error: AuditStreamDeliveryError;
```

Defined in: [src/stream/audit-stream.ts:35](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L35)

<a id="api-highwatermark-2"></a>

##### highWatermark

```ts
highWatermark: string;
```

Defined in: [src/stream/audit-stream.ts:33](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L33)

<a id="api-streamid-1"></a>

##### streamId

```ts
streamId: string;
```

Defined in: [src/stream/audit-stream.ts:30](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L30)

***

<a id="api-auditstreamdeadletterstore"></a>

### AuditStreamDeadLetterStore

Defined in: [src/stream/audit-stream.ts:38](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L38)

#### Methods

<a id="api-write"></a>

##### write()

```ts
write(deadLetter): Promise<void>;
```

Defined in: [src/stream/audit-stream.ts:39](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L39)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `deadLetter` | [`AuditStreamDeadLetter`](#api-auditstreamdeadletter) |

###### Returns

`Promise`\<`void`\>

***

<a id="api-auditstreamerrorcontext"></a>

### AuditStreamErrorContext

Defined in: [src/stream/audit-stream.ts:48](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L48)

#### Properties

<a id="api-attempt-1"></a>

##### attempt

```ts
attempt: number;
```

Defined in: [src/stream/audit-stream.ts:52](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L52)

<a id="api-batchid-2"></a>

##### batchId

```ts
batchId: string;
```

Defined in: [src/stream/audit-stream.ts:51](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L51)

<a id="api-phase-2"></a>

##### phase

```ts
phase: "delivery";
```

Defined in: [src/stream/audit-stream.ts:49](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L49)

<a id="api-streamid-2"></a>

##### streamId

```ts
streamId: string;
```

Defined in: [src/stream/audit-stream.ts:50](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L50)

<a id="api-terminal-1"></a>

##### terminal

```ts
terminal: boolean;
```

Defined in: [src/stream/audit-stream.ts:53](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L53)

***

<a id="api-auditstreamrunneroptions"></a>

### AuditStreamRunnerOptions

Defined in: [src/stream/audit-stream.ts:56](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L56)

#### Properties

<a id="api-checkpointstore"></a>

##### checkpointStore

```ts
checkpointStore: AuditStreamCheckpointStore;
```

Defined in: [src/stream/audit-stream.ts:60](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L60)

<a id="api-deadletterstore"></a>

##### deadLetterStore?

```ts
optional deadLetterStore?: AuditStreamDeadLetterStore;
```

Defined in: [src/stream/audit-stream.ts:61](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L61)

<a id="api-initialbackoffms"></a>

##### initialBackoffMs?

```ts
optional initialBackoffMs?: number;
```

Defined in: [src/stream/audit-stream.ts:63](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L63)

<a id="api-maxbackoffms"></a>

##### maxBackoffMs?

```ts
optional maxBackoffMs?: number;
```

Defined in: [src/stream/audit-stream.ts:64](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L64)

<a id="api-maxretries"></a>

##### maxRetries?

```ts
optional maxRetries?: number;
```

Defined in: [src/stream/audit-stream.ts:62](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L62)

<a id="api-onerror"></a>

##### onError?

```ts
optional onError?: (error, context) => void;
```

Defined in: [src/stream/audit-stream.ts:67](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L67)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `unknown` |
| `context` | [`AuditStreamErrorContext`](#api-auditstreamerrorcontext) |

###### Returns

`void`

<a id="api-onmetric"></a>

##### onMetric?

```ts
optional onMetric?: (metric) => void;
```

Defined in: [src/stream/audit-stream.ts:66](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L66)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `metric` | [`AuditStreamMetric`](#api-auditstreammetric) |

###### Returns

`void`

<a id="api-redact"></a>

##### redact?

```ts
optional redact?: (entry) => AuditEntry;
```

Defined in: [src/stream/audit-stream.ts:65](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L65)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `entry` | `Readonly`\<[`AuditEntry`](#api-auditentry)\> |

###### Returns

[`AuditEntry`](#api-auditentry)

<a id="api-scan-2"></a>

##### scan

```ts
scan: Omit<AuditScanOptions, "after" | "until" | "signal">;
```

Defined in: [src/stream/audit-stream.ts:58](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L58)

<a id="api-sink"></a>

##### sink

```ts
sink: AuditStreamSink;
```

Defined in: [src/stream/audit-stream.ts:59](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L59)

<a id="api-sleep"></a>

##### sleep?

```ts
optional sleep?: (delayMs, signal?) => Promise<void>;
```

Defined in: [src/stream/audit-stream.ts:68](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L68)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `delayMs` | `number` |
| `signal?` | `AbortSignal` |

###### Returns

`Promise`\<`void`\>

<a id="api-streamid-3"></a>

##### streamId

```ts
streamId: string;
```

Defined in: [src/stream/audit-stream.ts:57](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L57)

***

<a id="api-auditstreamrunresult"></a>

### AuditStreamRunResult

Defined in: [src/stream/audit-stream.ts:71](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L71)

#### Properties

<a id="api-batches"></a>

##### batches

```ts
batches: number;
```

Defined in: [src/stream/audit-stream.ts:75](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L75)

<a id="api-checkpoint-3"></a>

##### checkpoint

```ts
checkpoint: string | null;
```

Defined in: [src/stream/audit-stream.ts:76](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L76)

<a id="api-deadletteredentries"></a>

##### deadLetteredEntries

```ts
deadLetteredEntries: number;
```

Defined in: [src/stream/audit-stream.ts:74](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L74)

<a id="api-deliveredentries"></a>

##### deliveredEntries

```ts
deliveredEntries: number;
```

Defined in: [src/stream/audit-stream.ts:73](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L73)

<a id="api-status-2"></a>

##### status

```ts
status: "delivered" | "idle";
```

Defined in: [src/stream/audit-stream.ts:72](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L72)

***

<a id="api-auditstreamsink"></a>

### AuditStreamSink

Defined in: [src/stream/audit-stream.ts:22](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L22)

#### Methods

<a id="api-deliver"></a>

##### deliver()

```ts
deliver(entries, context): Promise<void>;
```

Defined in: [src/stream/audit-stream.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L23)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `entries` | readonly [`AuditEntry`](#api-auditentry)[] |
| `context` | [`AuditStreamBatchContext`](#api-auditstreambatchcontext) |

###### Returns

`Promise`\<`void`\>

***

<a id="api-auditstreamstate"></a>

### AuditStreamState

Defined in: [src/stream/audit-stream.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L4)

#### Properties

<a id="api-checkpoint-4"></a>

##### checkpoint

```ts
checkpoint: string | null;
```

Defined in: [src/stream/audit-stream.ts:5](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L5)

<a id="api-highwatermark-3"></a>

##### highWatermark

```ts
highWatermark: string | null;
```

Defined in: [src/stream/audit-stream.ts:6](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L6)

***

<a id="api-auditstreamstoresqloptions"></a>

### AuditStreamStoreSQLOptions

Defined in: [src/stream/postgres-store.ts:18](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L18)

#### Properties

<a id="api-checkpointtable"></a>

##### checkpointTable?

```ts
optional checkpointTable?: string;
```

Defined in: [src/stream/postgres-store.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L19)

<a id="api-deadlettertable"></a>

##### deadLetterTable?

```ts
optional deadLetterTable?: string;
```

Defined in: [src/stream/postgres-store.ts:20](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L20)

***

<a id="api-audittablesqloptions"></a>

### AuditTableSQLOptions

Defined in: [src/sql/index.ts:6](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L6)

#### Properties

<a id="api-enforcement"></a>

##### enforcement?

```ts
optional enforcement?: "trigger" | "rule";
```

Defined in: [src/sql/index.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L10)

<a id="api-ginindex"></a>

##### ginIndex?

```ts
optional ginIndex?: boolean;
```

Defined in: [src/sql/index.ts:11](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L11)

<a id="api-partitioned"></a>

##### partitioned?

```ts
optional partitioned?: boolean;
```

Defined in: [src/sql/index.ts:9](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L9)

<a id="api-provider-6"></a>

##### provider?

```ts
optional provider?: AuditDatabaseProvider;
```

Defined in: [src/sql/index.ts:7](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L7)

<a id="api-tablename-4"></a>

##### tableName?

```ts
optional tableName?: string;
```

Defined in: [src/sql/index.ts:8](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L8)

***

<a id="api-audittransactionmethods"></a>

### AuditTransactionMethods

Defined in: [src/prisma/audit-extension/audit-types.ts:26](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L26)

#### Type Parameters

| Type Parameter |
| ------ |
| `TTransactionClient` |

#### Methods

<a id="api-withauditlifecycle"></a>

##### withAuditLifecycle()

```ts
withAuditLifecycle<TResult>(input, callback): Promise<TResult>;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:31](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L31)

###### Type Parameters

| Type Parameter |
| ------ |
| `TResult` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`AuditLifecycleInput`](#api-auditlifecycleinput) |
| `callback` | (`tx`) => `Promise`\<`TResult`\> |

###### Returns

`Promise`\<`TResult`\>

<a id="api-withaudittransaction"></a>

##### withAuditTransaction()

```ts
withAuditTransaction<TResult>(callback, options?): Promise<TResult>;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:27](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L27)

###### Type Parameters

| Type Parameter |
| ------ |
| `TResult` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `callback` | (`tx`) => `Promise`\<`TResult`\> |
| `options?` | [`AuditTransactionOptions`](#api-audittransactionoptions) |

###### Returns

`Promise`\<`TResult`\>

***

<a id="api-audittransactionoptions"></a>

### AuditTransactionOptions

Defined in: [src/prisma/audit-extension/audit-types.ts:16](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L16)

#### Properties

<a id="api-isolationlevel"></a>

##### isolationLevel?

```ts
optional isolationLevel?: "ReadUncommitted" | "ReadCommitted" | "RepeatableRead" | "Serializable";
```

Defined in: [src/prisma/audit-extension/audit-types.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L19)

<a id="api-maxwait"></a>

##### maxWait?

```ts
optional maxWait?: number;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:17](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L17)

<a id="api-timeout"></a>

##### timeout?

```ts
optional timeout?: number;
```

Defined in: [src/prisma/audit-extension/audit-types.ts:18](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L18)

***

<a id="api-datadogauditstreamsinkoptions"></a>

### DatadogAuditStreamSinkOptions

Defined in: [src/stream/provider-sinks.ts:9](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L9)

#### Properties

<a id="api-apikey"></a>

##### apiKey

```ts
apiKey: string;
```

Defined in: [src/stream/provider-sinks.ts:11](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L11)

<a id="api-fetch"></a>

##### fetch?

```ts
optional fetch?: (input, init?) => Promise<Response>;
```

Defined in: [src/stream/provider-sinks.ts:15](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L15)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | `string` \| `URL` \| `Request` |
| `init?` | `RequestInit` |

###### Returns

`Promise`\<`Response`\>

<a id="api-service"></a>

##### service?

```ts
optional service?: string;
```

Defined in: [src/stream/provider-sinks.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L12)

<a id="api-source-3"></a>

##### source?

```ts
optional source?: string;
```

Defined in: [src/stream/provider-sinks.ts:13](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L13)

<a id="api-tags"></a>

##### tags?

```ts
optional tags?: string;
```

Defined in: [src/stream/provider-sinks.ts:14](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L14)

<a id="api-timeoutms-1"></a>

##### timeoutMs?

```ts
optional timeoutMs?: number;
```

Defined in: [src/stream/provider-sinks.ts:16](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L16)

<a id="api-url"></a>

##### url

```ts
url: string;
```

Defined in: [src/stream/provider-sinks.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L10)

***

<a id="api-ensurepartitionsoptions"></a>

### EnsurePartitionsOptions

Defined in: [src/sql/index.ts:14](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L14)

#### Properties

<a id="api-ahead"></a>

##### ahead?

```ts
optional ahead?: number;
```

Defined in: [src/sql/index.ts:17](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L17)

<a id="api-provider-7"></a>

##### provider?

```ts
optional provider?: AuditDatabaseProvider;
```

Defined in: [src/sql/index.ts:15](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L15)

<a id="api-tablename-5"></a>

##### tableName?

```ts
optional tableName?: string;
```

Defined in: [src/sql/index.ts:16](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L16)

***

<a id="api-httpauditstreamsinkoptions"></a>

### HttpAuditStreamSinkOptions

Defined in: [src/stream/http-sink.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L10)

#### Properties

<a id="api-fetch-1"></a>

##### fetch?

```ts
optional fetch?: (input, init?) => Promise<Response>;
```

Defined in: [src/stream/http-sink.ts:14](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L14)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | `string` \| `URL` \| `Request` |
| `init?` | `RequestInit` |

###### Returns

`Promise`\<`Response`\>

<a id="api-format"></a>

##### format?

```ts
optional format?: AuditHttpStreamFormat;
```

Defined in: [src/stream/http-sink.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L12)

<a id="api-headers"></a>

##### headers?

```ts
optional headers?: Record<string, string>;
```

Defined in: [src/stream/http-sink.ts:13](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L13)

<a id="api-serialize"></a>

##### serialize?

```ts
optional serialize?: (entries, context) => {
  body: string;
  contentType: string;
};
```

Defined in: [src/stream/http-sink.ts:16](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L16)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `entries` | readonly [`AuditEntry`](#api-auditentry)[] |
| `context` | [`AuditStreamBatchContext`](#api-auditstreambatchcontext) |

###### Returns

```ts
{
  body: string;
  contentType: string;
}
```

| Name | Type | Defined in |
| ------ | ------ | ------ |
| `body` | `string` | [src/stream/http-sink.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L19) |
| `contentType` | `string` | [src/stream/http-sink.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L19) |

<a id="api-timeoutms-2"></a>

##### timeoutMs?

```ts
optional timeoutMs?: number;
```

Defined in: [src/stream/http-sink.ts:15](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L15)

<a id="api-url-1"></a>

##### url

```ts
url: string;
```

Defined in: [src/stream/http-sink.ts:11](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L11)

***

<a id="api-manualauditloginput"></a>

### ManualAuditLogInput

Defined in: [src/interfaces/audit-entry.interface.ts:77](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L77)

#### Properties

<a id="api-action-5"></a>

##### action

```ts
action: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:78](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L78)

<a id="api-metadata-4"></a>

##### metadata?

```ts
optional metadata?: Record<string, unknown>;
```

Defined in: [src/interfaces/audit-entry.interface.ts:81](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L81)

<a id="api-result-3"></a>

##### result?

```ts
optional result?: "success" | "failure";
```

Defined in: [src/interfaces/audit-entry.interface.ts:82](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L82)

<a id="api-targetid-4"></a>

##### targetId?

```ts
optional targetId?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:79](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L79)

<a id="api-targettype-3"></a>

##### targetType?

```ts
optional targetType?: string;
```

Defined in: [src/interfaces/audit-entry.interface.ts:80](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L80)

***

<a id="api-manualaudittransactionhost"></a>

### ManualAuditTransactionHost

Defined in: [src/services/manual-audit-transaction.ts:5](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L5)

A Prisma client exposing the public interactive transaction API.

#### Properties

<a id="api-transaction-1"></a>

##### $transaction

```ts
$transaction: (...args) => any;
```

Defined in: [src/services/manual-audit-transaction.ts:6](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L6)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| ...`args` | `any`[] |

###### Returns

`any`

***

<a id="api-manualaudittransactionoptions"></a>

### ManualAuditTransactionOptions

Defined in: [src/services/manual-audit-transaction.ts:17](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L17)

#### Properties

<a id="api-isolationlevel-1"></a>

##### isolationLevel?

```ts
optional isolationLevel?:
  | "ReadUncommitted"
  | "ReadCommitted"
  | "RepeatableRead"
  | "Snapshot"
  | "Serializable";
```

Defined in: [src/services/manual-audit-transaction.ts:21](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L21)

The Prisma runtime, adapter and database must support this isolation level.

<a id="api-maxwait-1"></a>

##### maxWait?

```ts
optional maxWait?: number;
```

Defined in: [src/services/manual-audit-transaction.ts:18](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L18)

<a id="api-timeout-1"></a>

##### timeout?

```ts
optional timeout?: number;
```

Defined in: [src/services/manual-audit-transaction.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L19)

***

<a id="api-manualaudittransactionscope"></a>

### ManualAuditTransactionScope

Defined in: [src/services/manual-audit-transaction.ts:29](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L29)

#### Type Parameters

| Type Parameter |
| ------ |
| `TTransactionClient` |

#### Properties

<a id="api-log-1"></a>

##### log

```ts
readonly log: (input) => Promise<void>;
```

Defined in: [src/services/manual-audit-transaction.ts:32](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L32)

Always writes on this scope's transaction; await it to observe errors locally.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`ManualAuditLogInput`](#api-manualauditloginput) |

###### Returns

`Promise`\<`void`\>

<a id="api-tx"></a>

##### tx

```ts
readonly tx: TTransactionClient;
```

Defined in: [src/services/manual-audit-transaction.ts:30](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L30)

***

<a id="api-objectstorageauditstreamsinkoptions"></a>

### ObjectStorageAuditStreamSinkOptions

Defined in: [src/stream/provider-sinks.ts:109](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L109)

#### Properties

<a id="api-client-1"></a>

##### client

```ts
client: AuditObjectStorageClient;
```

Defined in: [src/stream/provider-sinks.ts:110](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L110)

<a id="api-isalreadyexists"></a>

##### isAlreadyExists?

```ts
optional isAlreadyExists?: (error) => boolean;
```

Defined in: [src/stream/provider-sinks.ts:112](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L112)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `unknown` |

###### Returns

`boolean`

<a id="api-prefix"></a>

##### prefix?

```ts
optional prefix?: string;
```

Defined in: [src/stream/provider-sinks.ts:111](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L111)

***

<a id="api-postgresauditstreamstoreoptions"></a>

### PostgresAuditStreamStoreOptions

Defined in: [src/stream/postgres-store.ts:11](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L11)

#### Properties

<a id="api-checkpointtable-1"></a>

##### checkpointTable?

```ts
optional checkpointTable?: string;
```

Defined in: [src/stream/postgres-store.ts:14](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L14)

<a id="api-deadlettertable-1"></a>

##### deadLetterTable?

```ts
optional deadLetterTable?: string;
```

Defined in: [src/stream/postgres-store.ts:15](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L15)

<a id="api-prisma-1"></a>

##### prisma

```ts
prisma: any;
```

Defined in: [src/stream/postgres-store.ts:12](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L12)

<a id="api-prismamodule-2"></a>

##### prismaModule?

```ts
optional prismaModule?: PrismaModuleLike;
```

Defined in: [src/stream/postgres-store.ts:13](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L13)

***

<a id="api-prismamodulelike"></a>

### PrismaModuleLike

Defined in: [src/prisma/prisma-namespace.ts:1](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/prisma-namespace.ts#L1)

#### Properties

<a id="api-prisma-2"></a>

##### Prisma

```ts
Prisma: {
  defineExtension: (extension) => any;
  dmmf?: {
     datamodel?: {
        models?: readonly {
           dbName?: string | null;
           fields?: readonly {
              dbName?: ...;
              isUpdatedAt?: ...;
              kind?: ...;
              name: ...;
              type?: ...;
           }[];
           kind?: string;
           name: string;
           schema?: string | null;
        }[];
     };
  };
  empty?: unknown;
  join?: (values, separator?, prefix?, suffix?) => unknown;
  raw?: (value) => unknown;
  sql?: (strings, ...values) => unknown;
};
```

Defined in: [src/prisma/prisma-namespace.ts:2](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/prisma-namespace.ts#L2)

###### defineExtension

```ts
defineExtension: (extension) => any;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `extension` | `any` |

###### Returns

`any`

###### dmmf?

```ts
optional dmmf?: {
  datamodel?: {
     models?: readonly {
        dbName?: string | null;
        fields?: readonly {
           dbName?: ...;
           isUpdatedAt?: ...;
           kind?: ...;
           name: ...;
           type?: ...;
        }[];
        kind?: string;
        name: string;
        schema?: string | null;
     }[];
  };
};
```

###### dmmf.datamodel?

```ts
optional datamodel?: {
  models?: readonly {
     dbName?: string | null;
     fields?: readonly {
        dbName?: ...;
        isUpdatedAt?: ...;
        kind?: ...;
        name: ...;
        type?: ...;
     }[];
     kind?: string;
     name: string;
     schema?: string | null;
  }[];
};
```

###### dmmf.datamodel.models?

```ts
optional models?: readonly {
  dbName?: string | null;
  fields?: readonly {
     dbName?: ...;
     isUpdatedAt?: ...;
     kind?: ...;
     name: ...;
     type?: ...;
  }[];
  kind?: string;
  name: string;
  schema?: string | null;
}[];
```

###### empty?

```ts
optional empty?: unknown;
```

###### join?

```ts
optional join?: (values, separator?, prefix?, suffix?) => unknown;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `values` | readonly `any`[] |
| `separator?` | `string` |
| `prefix?` | `string` |
| `suffix?` | `string` |

###### Returns

`unknown`

###### raw?

```ts
optional raw?: (value) => unknown;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` |

###### Returns

`unknown`

###### sql?

```ts
optional sql?: (strings, ...values) => unknown;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `strings` | `TemplateStringsArray` \| readonly `string`[] |
| ...`values` | `any`[] |

###### Returns

`unknown`

***

<a id="api-splunkauditstreamsinkoptions"></a>

### SplunkAuditStreamSinkOptions

Defined in: [src/stream/provider-sinks.ts:55](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L55)

#### Properties

<a id="api-fetch-2"></a>

##### fetch?

```ts
optional fetch?: (input, init?) => Promise<Response>;
```

Defined in: [src/stream/provider-sinks.ts:62](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L62)

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | `string` \| `URL` \| `Request` |
| `init?` | `RequestInit` |

###### Returns

`Promise`\<`Response`\>

<a id="api-host"></a>

##### host?

```ts
optional host?: string;
```

Defined in: [src/stream/provider-sinks.ts:61](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L61)

<a id="api-index"></a>

##### index?

```ts
optional index?: string;
```

Defined in: [src/stream/provider-sinks.ts:58](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L58)

<a id="api-source-4"></a>

##### source?

```ts
optional source?: string;
```

Defined in: [src/stream/provider-sinks.ts:59](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L59)

<a id="api-sourcetype"></a>

##### sourcetype?

```ts
optional sourcetype?: string;
```

Defined in: [src/stream/provider-sinks.ts:60](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L60)

<a id="api-timeoutms-3"></a>

##### timeoutMs?

```ts
optional timeoutMs?: number;
```

Defined in: [src/stream/provider-sinks.ts:63](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L63)

<a id="api-token"></a>

##### token

```ts
token: string;
```

Defined in: [src/stream/provider-sinks.ts:57](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L57)

<a id="api-url-2"></a>

##### url

```ts
url: string;
```

Defined in: [src/stream/provider-sinks.ts:56](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/provider-sinks.ts#L56)

***

<a id="api-sqlserverauditcolumninspection"></a>

### SqlServerAuditColumnInspection

Defined in: [src/sql/sqlserver-maintenance.ts:112](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L112)

#### Properties

<a id="api-computed"></a>

##### computed

```ts
computed: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:117](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L117)

<a id="api-defaultdefinition"></a>

##### defaultDefinition?

```ts
optional defaultDefinition?: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:120](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L120)

<a id="api-definition"></a>

##### definition?

```ts
optional definition?: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:119](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L119)

<a id="api-maxlength"></a>

##### maxLength

```ts
maxLength: number;
```

Defined in: [src/sql/sqlserver-maintenance.ts:115](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L115)

<a id="api-name-2"></a>

##### name

```ts
name: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:113](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L113)

<a id="api-nullable"></a>

##### nullable

```ts
nullable: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:116](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L116)

<a id="api-scale"></a>

##### scale

```ts
scale: number;
```

Defined in: [src/sql/sqlserver-maintenance.ts:118](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L118)

<a id="api-type-1"></a>

##### type

```ts
type: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:114](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L114)

***

<a id="api-sqlserverauditconstraintinspection"></a>

### SqlServerAuditConstraintInspection

Defined in: [src/sql/sqlserver-maintenance.ts:139](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L139)

#### Properties

<a id="api-definition-1"></a>

##### definition?

```ts
optional definition?: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:143](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L143)

<a id="api-disabled"></a>

##### disabled

```ts
disabled: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:141](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L141)

<a id="api-name-3"></a>

##### name

```ts
name: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:140](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L140)

<a id="api-untrusted"></a>

##### untrusted

```ts
untrusted: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:142](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L142)

***

<a id="api-sqlserverauditindexinspection"></a>

### SqlServerAuditIndexInspection

Defined in: [src/sql/sqlserver-maintenance.ts:123](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L123)

#### Properties

<a id="api-disabled-1"></a>

##### disabled

```ts
disabled: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:126](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L126)

<a id="api-keys"></a>

##### keys

```ts
keys: {
  descending: boolean;
  name: string;
}[];
```

Defined in: [src/sql/sqlserver-maintenance.ts:128](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L128)

###### descending

```ts
descending: boolean;
```

###### name

```ts
name: string;
```

<a id="api-name-4"></a>

##### name

```ts
name: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:124](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L124)

<a id="api-primarykey-1"></a>

##### primaryKey

```ts
primaryKey: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:127](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L127)

<a id="api-type-2"></a>

##### type

```ts
type: number;
```

Defined in: [src/sql/sqlserver-maintenance.ts:125](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L125)

***

<a id="api-sqlserverauditstorageinspection"></a>

### SqlServerAuditStorageInspection

Defined in: [src/sql/sqlserver-maintenance.ts:146](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L146)

#### Properties

<a id="api-cause-2"></a>

##### cause?

```ts
optional cause?: unknown;
```

Defined in: [src/sql/sqlserver-maintenance.ts:160](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L160)

Original inspection failure, when database access or result decoding failed.

<a id="api-columns"></a>

##### columns

```ts
columns: SqlServerAuditColumnInspection[];
```

Defined in: [src/sql/sqlserver-maintenance.ts:154](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L154)

<a id="api-constraints"></a>

##### constraints

```ts
constraints: SqlServerAuditConstraintInspection[];
```

Defined in: [src/sql/sqlserver-maintenance.ts:157](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L157)

<a id="api-enforcementverified"></a>

##### enforcementVerified

```ts
enforcementVerified: false;
```

Defined in: [src/sql/sqlserver-maintenance.ts:151](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L151)

Catalog inspection does not prove a trigger body enforces append-only behavior.

<a id="api-indexes"></a>

##### indexes

```ts
indexes: SqlServerAuditIndexInspection[];
```

Defined in: [src/sql/sqlserver-maintenance.ts:155](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L155)

<a id="api-issues"></a>

##### issues

```ts
issues: {
  code: string;
  message: string;
  object?: string;
}[];
```

Defined in: [src/sql/sqlserver-maintenance.ts:158](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L158)

###### code

```ts
code: string;
```

###### message

```ts
message: string;
```

###### object?

```ts
optional object?: string;
```

<a id="api-metadatacomplete"></a>

##### metadataComplete

```ts
metadataComplete: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:149](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L149)

<a id="api-readindexsessioncompatible"></a>

##### readIndexSessionCompatible

```ts
readIndexSessionCompatible: boolean | null;
```

Defined in: [src/sql/sqlserver-maintenance.ts:153](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L153)

Effective options on this inspection connection, not every pooled writer.

<a id="api-status-3"></a>

##### status

```ts
status: "inspected" | "missing" | "unavailable";
```

Defined in: [src/sql/sqlserver-maintenance.ts:148](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L148)

<a id="api-tablename-6"></a>

##### tableName

```ts
tableName: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:147](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L147)

<a id="api-triggers"></a>

##### triggers

```ts
triggers: SqlServerAuditTriggerInspection[];
```

Defined in: [src/sql/sqlserver-maintenance.ts:156](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L156)

***

<a id="api-sqlserverauditstorageoptions"></a>

### SqlServerAuditStorageOptions

Defined in: [src/sql/sqlserver-maintenance.ts:3](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L3)

#### Properties

<a id="api-tablename-7"></a>

##### tableName?

```ts
optional tableName?: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L4)

***

<a id="api-sqlserveraudittriggerinspection"></a>

### SqlServerAuditTriggerInspection

Defined in: [src/sql/sqlserver-maintenance.ts:131](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L131)

#### Properties

<a id="api-definitionavailable"></a>

##### definitionAvailable

```ts
definitionAvailable: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:136](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L136)

<a id="api-disabled-2"></a>

##### disabled

```ts
disabled: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:133](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L133)

<a id="api-events"></a>

##### events

```ts
events: string[];
```

Defined in: [src/sql/sqlserver-maintenance.ts:135](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L135)

<a id="api-insteadof"></a>

##### insteadOf

```ts
insteadOf: boolean;
```

Defined in: [src/sql/sqlserver-maintenance.ts:134](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L134)

<a id="api-name-5"></a>

##### name

```ts
name: string;
```

Defined in: [src/sql/sqlserver-maintenance.ts:132](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L132)

## Type Aliases

<a id="api-actorextractor"></a>

### ActorExtractor

```ts
type ActorExtractor = (req) =>
  | AuditActor
| Promise<AuditActor>;
```

Defined in: [src/interfaces/actor.interface.ts:7](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/actor.interface.ts#L7)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `req` | `any` |

#### Returns

  \| [`AuditActor`](#api-auditactor)
  \| `Promise`\<[`AuditActor`](#api-auditactor)\>

***

<a id="api-auditbatchoverflow"></a>

### AuditBatchOverflow

```ts
type AuditBatchOverflow = "reject" | "summary";
```

Defined in: [src/prisma/audit-extension/audit-types.ts:5](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L5)

***

<a id="api-auditconfigextensionoptions-1"></a>

### AuditConfigExtensionOptions

```ts
type AuditConfigExtensionOptions = ExtensionSettings & Forbidden<keyof AuditConfigSharedOptions>;
```

Defined in: [src/define-audit-config.ts:25](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L25)

***

<a id="api-auditconfiginput"></a>

### AuditConfigInput

```ts
type AuditConfigInput =
  | {
  extension?: AuditConfigExtensionOptions;
  module: AuditConfigModuleOptions;
  schema?: AuditConfigSchemaOptions;
  shared?: PostgreSqlSharedOptions;
}
  | {
  extension?: undefined;
  module: AuditConfigModuleOptions;
  schema?: PortableSchemaOptions;
  shared: AuditConfigSharedOptions;
};
```

Defined in: [src/define-audit-config.ts:44](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L44)

PostgreSQL supports automatic tracking and every schema option. A SQL Server
or dynamically selected provider supports the portable manual configuration;
narrow the provider before enabling PostgreSQL-only features.

***

<a id="api-auditconfigmoduleoptions-1"></a>

### AuditConfigModuleOptions

```ts
type AuditConfigModuleOptions = ModuleSettings & Forbidden<
  | keyof AuditConfigSharedOptions
| "prisma">;
```

Defined in: [src/define-audit-config.ts:23](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L23)

***

<a id="api-auditconfigschemaoptions-1"></a>

### AuditConfigSchemaOptions

```ts
type AuditConfigSchemaOptions = SchemaSettings & Forbidden<keyof AuditConfigSharedOptions>;
```

Defined in: [src/define-audit-config.ts:27](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L27)

***

<a id="api-auditconfigsharedoptions"></a>

### AuditConfigSharedOptions

```ts
type AuditConfigSharedOptions = AuditSharedOptions & Pick<AuditLogModuleOptions, "prismaModule" | "sensitiveFields" | "sensitiveFieldsByModel">;
```

Defined in: [src/define-audit-config.ts:13](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L13)

Settings applied to both manual and automatic audit paths.

***

<a id="api-auditconsistency"></a>

### AuditConsistency

```ts
type AuditConsistency = "atomic-required" | "best-effort";
```

Defined in: [src/prisma/audit-extension/audit-types.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension/audit-types.ts#L4)

***

<a id="api-auditcsvcolumnversion"></a>

### AuditCsvColumnVersion

```ts
type AuditCsvColumnVersion = "v1";
```

Defined in: [src/interfaces/audit-entry.interface.ts:70](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L70)

***

<a id="api-auditcsvoptions"></a>

### AuditCsvOptions

```ts
type AuditCsvOptions = AuditScanOptions & {
  columns?: AuditCsvColumnVersion;
  includeBom?: boolean;
};
```

Defined in: [src/interfaces/audit-entry.interface.ts:72](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L72)

#### Type Declaration

| Name | Type | Defined in |
| ------ | ------ | ------ |
| `columns?` | [`AuditCsvColumnVersion`](#api-auditcsvcolumnversion) | [src/interfaces/audit-entry.interface.ts:73](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L73) |
| `includeBom?` | `boolean` | [src/interfaces/audit-entry.interface.ts:74](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L74) |

***

<a id="api-auditdatabaseprovider"></a>

### AuditDatabaseProvider

```ts
type AuditDatabaseProvider = "postgresql" | "sqlserver";
```

Defined in: [src/sql/provider.ts:2](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/provider.ts#L2)

Database used by the audit storage. PostgreSQL remains the default.

***

<a id="api-auditerrorcode"></a>

### AuditErrorCode

```ts
type AuditErrorCode =
  | "AUDIT_CONTEXT_INVALID"
  | "AUDIT_TENANT_INVALID"
  | "AUDIT_INPUT_INVALID"
  | "AUDIT_SERIALIZATION_FAILED"
  | "AUDIT_METADATA_TOO_LARGE"
  | "AUDIT_INSERT_FAILED"
  | "AUDIT_TRANSACTION_FAILED"
  | "AUDIT_DELIVERY_FAILED";
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:21](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L21)

Stable diagnostic classifications; the original thrown error is preserved.

***

<a id="api-auditerrorphase"></a>

### AuditErrorPhase

```ts
type AuditErrorPhase =
  | "pre-read"
  | "insert"
  | "post-read"
  | "tenant-resolution"
  | "context"
  | "validation"
  | "serialization"
  | "delivery";
```

Defined in: [src/interfaces/audit-shared-options.interface.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-shared-options.interface.ts#L10)

***

<a id="api-auditexportscope"></a>

### AuditExportScope

```ts
type AuditExportScope =
  | {
  allTenants?: never;
  tenantId: string;
}
  | {
  allTenants: true;
  tenantId?: never;
};
```

Defined in: [src/interfaces/audit-entry.interface.ts:47](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L47)

***

<a id="api-audithttpstreamformat"></a>

### AuditHttpStreamFormat

```ts
type AuditHttpStreamFormat = "json" | "ndjson";
```

Defined in: [src/stream/http-sink.ts:8](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/http-sink.ts#L8)

***

<a id="api-auditinputerrorcode-1"></a>

### AuditInputErrorCode

```ts
type AuditInputErrorCode = "AUDIT_INPUT_INVALID" | "AUDIT_METADATA_TOO_LARGE";
```

Defined in: [src/services/manual-audit-validation.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-validation.ts#L4)

***

<a id="api-auditoutboxemitoptions"></a>

### AuditOutboxEmitOptions

```ts
type AuditOutboxEmitOptions = {
  causationId: string;
  correlationId: string;
  idempotencyKey: string;
} &
  | {
  tenantId: string;
  tenantScope?: never;
}
  | {
  tenantId?: never;
  tenantScope: "global";
};
```

Defined in: [src/delivery/outbox-audit-delivery.ts:18](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L18)

Explicit tenant scope and stable lineage passed to the Outbox emitter.

#### Type Declaration

| Name | Type | Defined in |
| ------ | ------ | ------ |
| `causationId` | `string` | [src/delivery/outbox-audit-delivery.ts:21](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L21) |
| `correlationId` | `string` | [src/delivery/outbox-audit-delivery.ts:20](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L20) |
| `idempotencyKey` | `string` | [src/delivery/outbox-audit-delivery.ts:19](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L19) |

***

<a id="api-auditscanoptions"></a>

### AuditScanOptions

```ts
type AuditScanOptions = AuditExportScope & {
  action?: string;
  actorId?: string;
  after?: string;
  batchSize?: number;
  from?: Date;
  signal?: AbortSignal;
  targetId?: string;
  targetType?: string;
  to?: Date;
  until?: string;
};
```

Defined in: [src/interfaces/audit-entry.interface.ts:51](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L51)

#### Type Declaration

| Name | Type | Defined in |
| ------ | ------ | ------ |
| `action?` | `string` | [src/interfaces/audit-entry.interface.ts:52](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L52) |
| `actorId?` | `string` | [src/interfaces/audit-entry.interface.ts:53](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L53) |
| `after?` | `string` | [src/interfaces/audit-entry.interface.ts:59](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L59) |
| `batchSize?` | `number` | [src/interfaces/audit-entry.interface.ts:58](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L58) |
| `from?` | `Date` | [src/interfaces/audit-entry.interface.ts:56](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L56) |
| `signal?` | `AbortSignal` | [src/interfaces/audit-entry.interface.ts:61](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L61) |
| `targetId?` | `string` | [src/interfaces/audit-entry.interface.ts:55](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L55) |
| `targetType?` | `string` | [src/interfaces/audit-entry.interface.ts:54](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L54) |
| `to?` | `Date` | [src/interfaces/audit-entry.interface.ts:57](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L57) |
| `until?` | `string` | [src/interfaces/audit-entry.interface.ts:60](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/interfaces/audit-entry.interface.ts#L60) |

***

<a id="api-auditstreammetric"></a>

### AuditStreamMetric

```ts
type AuditStreamMetric =
  | {
  attempt: number;
  entries: number;
  name: "batch_delivered";
  streamId: string;
}
  | {
  attempt: number;
  delayMs: number;
  entries: number;
  name: "batch_retried";
  streamId: string;
}
  | {
  entries: number;
  name: "batch_dead_lettered";
  streamId: string;
}
  | {
  name: "run_failed";
  streamId: string;
};
```

Defined in: [src/stream/audit-stream.ts:42](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/audit-stream.ts#L42)

***

<a id="api-manualaudittransactionclient"></a>

### ManualAuditTransactionClient

```ts
type ManualAuditTransactionClient<TClient> = TClient extends {
  $transaction: Promise<TResult>;
} ? TTransactionClient : never;
```

Defined in: [src/services/manual-audit-transaction.ts:10](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/manual-audit-transaction.ts#L10)

Infer the generated client's transaction models without importing a Prisma client.

#### Type Parameters

| Type Parameter |
| ------ |
| `TClient` |

## Variables

<a id="api-audit_action_key"></a>

### AUDIT\_ACTION\_KEY

```ts
const AUDIT_ACTION_KEY: "AUDIT_ACTION" = 'AUDIT_ACTION';
```

Defined in: [src/decorators/audit-action.decorator.ts:3](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/decorators/audit-action.decorator.ts#L3)

***

<a id="api-audit_csv_columns_v1"></a>

### AUDIT\_CSV\_COLUMNS\_V1

```ts
const AUDIT_CSV_COLUMNS_V1: readonly ["schemaVersion", "id", "tenantId", "actorId", "actorType", "actorIp", "action", "targetType", "targetId", "source", "result", "changes", "metadata", "createdAt"];
```

Defined in: [src/services/audit-csv.ts:3](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-csv.ts#L3)

***

<a id="api-audit_log_options"></a>

### AUDIT\_LOG\_OPTIONS

```ts
const AUDIT_LOG_OPTIONS: typeof AUDIT_LOG_OPTIONS;
```

Defined in: [src/audit-log.constants.ts:1](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/audit-log.constants.ts#L1)

***

<a id="api-audit_outbox_event_type"></a>

### AUDIT\_OUTBOX\_EVENT\_TYPE

```ts
const AUDIT_OUTBOX_EVENT_TYPE: "nestarc.audit.recorded.v1" = 'nestarc.audit.recorded.v1';
```

Defined in: [src/delivery/outbox-audit-delivery.ts:9](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L9)

Stable event type for the version 1 audit delivery allowlist.

***

<a id="api-audit_reason_key"></a>

### AUDIT\_REASON\_KEY

```ts
const AUDIT_REASON_KEY: "AUDIT_REASON" = 'AUDIT_REASON';
```

Defined in: [src/decorators/audit-reason.decorator.ts:3](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/decorators/audit-reason.decorator.ts#L3)

***

<a id="api-no_audit_key"></a>

### NO\_AUDIT\_KEY

```ts
const NO_AUDIT_KEY: "NO_AUDIT" = 'NO_AUDIT';
```

Defined in: [src/decorators/no-audit.decorator.ts:3](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/decorators/no-audit.decorator.ts#L3)

## Functions

<a id="api-applyauditstreamstoreschema"></a>

### applyAuditStreamStoreSchema()

```ts
function applyAuditStreamStoreSchema(prisma, options?): Promise<void>;
```

Defined in: [src/stream/postgres-store.ts:118](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L118)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `prisma` | `any` |
| `options` | [`AuditStreamStoreSQLOptions`](#api-auditstreamstoresqloptions) |

#### Returns

`Promise`\<`void`\>

***

<a id="api-applyaudittableschema"></a>

### applyAuditTableSchema()

```ts
function applyAuditTableSchema(prisma, options?): Promise<void>;
```

Defined in: [src/sql/index.ts:267](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L267)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `prisma` | `any` |
| `options` | [`AuditTableSQLOptions`](#api-audittablesqloptions) |

#### Returns

`Promise`\<`void`\>

***

<a id="api-applysqlserverauditreadindexes"></a>

### applySqlServerAuditReadIndexes()

```ts
function applySqlServerAuditReadIndexes(prisma, options?): Promise<void>;
```

Defined in: [src/sql/sqlserver-maintenance.ts:103](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L103)

Run with an installer identity. Batches are sequential, additive, and not atomic.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `prisma` | `SqlServerSchemaClient` |
| `options` | [`SqlServerAuditStorageOptions`](#api-sqlserverauditstorageoptions) |

#### Returns

`Promise`\<`void`\>

***

<a id="api-auditaction"></a>

### AuditAction()

```ts
function AuditAction(action): CustomDecorator<string>;
```

Defined in: [src/decorators/audit-action.decorator.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/decorators/audit-action.decorator.ts#L4)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `action` | `string` |

#### Returns

`CustomDecorator`\<`string`\>

***

<a id="api-auditreason"></a>

### AuditReason()

```ts
function AuditReason(reason): CustomDecorator<string>;
```

Defined in: [src/decorators/audit-reason.decorator.ts:5](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/decorators/audit-reason.decorator.ts#L5)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `reason` | `string` |

#### Returns

`CustomDecorator`\<`string`\>

***

<a id="api-createauditedclient"></a>

### createAuditedClient()

```ts
function createAuditedClient<TClient>(client, options): TClient & AuditTransactionMethods<TransactionClientOf<TClient>> & AuditCapabilityMethods;
```

Defined in: [src/prisma/audit-extension.ts:235](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension.ts#L235)

Creates an audited Prisma client while preserving the base client and
interactive transaction callback types.

#### Type Parameters

| Type Parameter |
| ------ |
| `TClient` *extends* `InteractiveTransactionHost` |

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `client` | `TClient` |
| `options` | [`AuditExtensionOptions`](#api-auditextensionoptions) |

#### Returns

`TClient` & [`AuditTransactionMethods`](#api-audittransactionmethods)\<`TransactionClientOf`\<`TClient`\>\> & [`AuditCapabilityMethods`](#api-auditcapabilitymethods)

***

<a id="api-createauditextension"></a>

### createAuditExtension()

```ts
function createAuditExtension(options): any;
```

Defined in: [src/prisma/audit-extension.ts:80](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/prisma/audit-extension.ts#L80)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditExtensionOptions`](#api-auditextensionoptions) |

#### Returns

`any`

***

<a id="api-createoutboxauditdelivery"></a>

### createOutboxAuditDelivery()

```ts
function createOutboxAuditDelivery(emitter): AuditDeliveryAdapter;
```

Defined in: [src/delivery/outbox-audit-delivery.ts:40](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/delivery/outbox-audit-delivery.ts#L40)

Stage an audit event in the same PostgreSQL transaction through OutboxEmitter.
The emitter and Outbox schema are application-owned. Use a PostgreSQL managed
manual transaction or atomic-required Prisma tracking. Publishing remains
Outbox's at-least-once delivery; consumers deduplicate by payload.auditId.
No mapper or raw metadata is exposed by this initial event contract.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `emitter` | [`AuditOutboxEmitter`](#api-auditoutboxemitter) |

#### Returns

[`AuditDeliveryAdapter`](#api-auditdeliveryadapter)

***

<a id="api-defineauditconfig"></a>

### defineAuditConfig()

Build independent module, extension, DDL and partition options synchronously.
Does not create clients, invoke callbacks, register Nest modules or perform I/O.
Existing defaults are left to the consuming APIs.

#### Call Signature

```ts
function defineAuditConfig(input): AuditConfig<AuditExtensionOptions>;
```

Defined in: [src/define-audit-config.ts:122](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L122)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`AuditConfigInput`](#api-auditconfiginput) & \{ `extension`: [`AuditConfigExtensionOptions`](#api-auditconfigextensionoptions-1); \} |

##### Returns

[`AuditConfig`](#api-auditconfig)\<[`AuditExtensionOptions`](#api-auditextensionoptions)\>

#### Call Signature

```ts
function defineAuditConfig(input): AuditConfig<undefined>;
```

Defined in: [src/define-audit-config.ts:123](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L123)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`AuditConfigInput`](#api-auditconfiginput) & \{ `extension?`: `undefined`; \} |

##### Returns

[`AuditConfig`](#api-auditconfig)\<`undefined`\>

#### Call Signature

```ts
function defineAuditConfig(input): AuditConfig;
```

Defined in: [src/define-audit-config.ts:124](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/define-audit-config.ts#L124)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `input` | [`AuditConfigInput`](#api-auditconfiginput) |

##### Returns

[`AuditConfig`](#api-auditconfig)

***

<a id="api-ensurepartitions"></a>

### ensurePartitions()

```ts
function ensurePartitions(prisma, options?): Promise<string[]>;
```

Defined in: [src/sql/index.ts:302](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L302)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `prisma` | `any` |
| `options` | [`EnsurePartitionsOptions`](#api-ensurepartitionsoptions) |

#### Returns

`Promise`\<`string`[]\>

***

<a id="api-getauditstreamstorestatements"></a>

### getAuditStreamStoreStatements()

```ts
function getAuditStreamStoreStatements(options?): string[];
```

Defined in: [src/stream/postgres-store.ts:88](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/stream/postgres-store.ts#L88)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditStreamStoreSQLOptions`](#api-auditstreamstoresqloptions) |

#### Returns

`string`[]

***

<a id="api-getaudittablesql"></a>

### getAuditTableSQL()

```ts
function getAuditTableSQL(options?): string;
```

Defined in: [src/sql/index.ts:248](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L248)

SQL Server output requires sqlcmd or SSMS SQLCMD mode for fail-fast execution.
Use getAuditTableStatements/applyAuditTableSchema for Prisma.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditTableSQLOptions`](#api-audittablesqloptions) |

#### Returns

`string`

***

<a id="api-getaudittablestatements"></a>

### getAuditTableStatements()

```ts
function getAuditTableStatements(options?): string[];
```

Defined in: [src/sql/index.ts:222](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/index.ts#L222)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`AuditTableSQLOptions`](#api-audittablesqloptions) |

#### Returns

`string`[]

***

<a id="api-getsqlserverauditreadindexstatements"></a>

### getSqlServerAuditReadIndexStatements()

```ts
function getSqlServerAuditReadIndexStatements(options?): string[];
```

Defined in: [src/sql/sqlserver-maintenance.ts:53](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L53)

Opt-in additive indexes for tenant-scoped SQL Server history queries.
Original NVARCHAR(MAX) values are unchanged. Queries must retain full-value
exact BIN2 equality and DATALENGTH predicates alongside matching BIN2 prefix
predicates. Prefixes alone do not establish identity equality.
Indexed computed columns require compatible SET options on every writer;
these installer batches configure only their own connections.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`SqlServerAuditStorageOptions`](#api-sqlserverauditstorageoptions) |

#### Returns

`string`[]

***

<a id="api-inspectsqlserverauditstorage"></a>

### inspectSqlServerAuditStorage()

```ts
function inspectSqlServerAuditStorage(prisma, options?): Promise<SqlServerAuditStorageInspection>;
```

Defined in: [src/sql/sqlserver-maintenance.ts:193](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/sql/sqlserver-maintenance.ts#L193)

Read-only catalog diagnostics. Use an installer/diagnostic identity with VIEW
DEFINITION for complete results; INSERT-only runtime access remains sufficient
for logging. Missing metadata is never interpreted as an absent table unless
the connection is the effective database owner. A scope grant can still be
overridden by an object-level DENY, so it cannot prove absence on its own.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `prisma` | `SqlServerInspectionClient` |
| `options` | [`SqlServerAuditStorageOptions`](#api-sqlserverauditstorageoptions) |

#### Returns

`Promise`\<[`SqlServerAuditStorageInspection`](#api-sqlserverauditstorageinspection)\>

***

<a id="api-mergecontextmetadata"></a>

### mergeContextMetadata()

```ts
function mergeContextMetadata(input?): Record<string, unknown> | undefined;
```

Defined in: [src/services/audit-context.ts:63](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/services/audit-context.ts#L63)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `input?` | `Record`\<`string`, `unknown`\> |

#### Returns

`Record`\<`string`, `unknown`\> \| `undefined`

***

<a id="api-noaudit-1"></a>

### NoAudit()

```ts
function NoAudit(): CustomDecorator<string>;
```

Defined in: [src/decorators/no-audit.decorator.ts:4](https://github.com/nestarc/nestjs-audit-log/blob/4574df9e675f01b1ced93d372f7e485c8cdbd80f/src/decorators/no-audit.decorator.ts#L4)

#### Returns

`CustomDecorator`\<`string`\>

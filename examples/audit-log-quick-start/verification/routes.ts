import type { AuditLogModuleOptions } from '@nestarc/audit-log';
import { RequestMethod } from '@nestjs/common';

// Exercise the installed declaration without relying on Nest's private paths.
const routes: NonNullable<AuditLogModuleOptions['excludeRoutes']> = [
  { path: 'health', method: RequestMethod.GET, version: '1' },
];
// @ts-expect-error A route object requires an HTTP method.
routes.push({ path: 'health' });
// @ts-expect-error The audit option accepts route objects only.
routes.push('health');

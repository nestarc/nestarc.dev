export const koreanPackageSlugs = [
  'actions', 'audit-log', 'feature-flag', 'idempotency', 'inbox', 'outbox', 'pagination', 'rag', 'tenancy', 'webhook',
]

export function packageLink(slug, locale) {
  const translated = locale === 'ko' && koreanPackageSlugs.includes(slug)
  return {
    text: locale === 'ko' && !translated ? slug + ' (영문)' : slug,
    link: (translated ? '/ko' : '') + '/packages/' + slug + '/',
  }
}

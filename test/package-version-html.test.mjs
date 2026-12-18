import assert from 'node:assert/strict'
import test from 'node:test'
import { protectPackageVersions } from '../.vitepress/package-version-html.mjs'

test('protects scoped and unscoped npm pins in inline and highlighted code', () => {
  const input = '<p><code>npm install @nestarc/rbac@0.2 prisma@7.10.1</code></p>' +
    '<pre><code><span class="line"><span>npm install</span>' +
    '<span> @prisma/client@7.10.1</span></span></code></pre>' +
    '<code>&quot;@nestarc/tenancy@0.16.6&quot;</code>'
  const output = protectPackageVersions(input)
  assert.equal(output, '<p><code>npm install <!--email_off-->@nestarc/rbac@0.2<!--/email_off--> ' +
    '<!--email_off-->prisma@7.10.1<!--/email_off--></code></p>' +
    '<pre><code><span class="line"><span>npm install</span>' +
    '<span> <!--email_off-->@prisma/client@7.10.1<!--/email_off--></span></span></code></pre>' +
    '<code>&quot;<!--email_off-->@nestarc/tenancy@0.16.6<!--/email_off-->&quot;</code>')
  assert.equal(protectPackageVersions(output), output)
})

test('protects the entire prerelease version when installing Actions', () => {
  const pin = '@nestarc/actions@0.1.0-alpha.0'
  const input = '<code>npm install --save-exact ' + pin + '</code>'
  assert.equal(protectPackageVersions(input), input.replace(pin, '<!--email_off-->' + pin + '<!--/email_off-->'))
})

test('keeps real addresses under email protection even next to a package pin', () => {
  const code = '<code>npm install @nestarc/jobs@0.4.2 # dev@example.org user@1.2.3.example.org</code>'
  assert.equal(protectPackageVersions(code), code.replace('@nestarc/jobs@0.4.2',
    '<!--email_off-->@nestarc/jobs@0.4.2<!--/email_off-->'))
})

test('preserves prose, attributes, scripts, comments, and database URLs', () => {
  const input = '<p>prisma@7.10.1 <a href="mailto:help@example.org">help@example.org</a></p>' +
    '<code title="npm install pg@8.23.0">postgresql://test:test@127.0.0.1:5433/app</code>' +
    '<script>const text = "<code>npm install pg@8.23.0</code>"</script>' +
    '<!-- <code>pg@8.23.0</code> -->' +
    '<!--email_off--><code>pg@8.23.0</code><!--/email_off-->'
  assert.equal(protectPackageVersions(input), input)
})

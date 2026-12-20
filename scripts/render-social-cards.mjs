// Regenerate the static social previews after updating the localized SVG template.
// Run manually with Playwright Chromium and Korean system fonts installed.
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'

const template = new URL('../public/og-default.svg', import.meta.url)
const browser = await chromium.launch()
try {
  for (const lang of ['en', 'ko']) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
    await page.goto(template.href)
    // SVG systemLanguage can follow the host OS rather than the browser context.
    await page.locator('switch').evaluate((element, lang) => {
      const group = [...element.children].find(child => (child.getAttribute('systemLanguage') || 'en') === lang)
      if (!group) throw new Error(`Missing social card language: ${lang}`)
      group.removeAttribute('systemLanguage')
      element.replaceWith(group)
    }, lang)
    const name = lang === 'ko' ? 'og-default-ko.png' : 'og-default.png'
    await page.screenshot({ path: fileURLToPath(new URL(name, template)) })
    await page.close()
  }
} finally {
  await browser.close()
}

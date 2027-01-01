import { readFile } from 'node:fs/promises'
import path from 'node:path'

export const dist = path.resolve(import.meta.dirname, '../.vitepress/dist')
export const site = 'https://nestarc.test'

export async function serveBuild(route, pauseHome = false) {
  const { origin, pathname } = new URL(route.request().url())
  if (origin !== site || route.request().method() !== 'GET') return route.abort()
  const file = path.join(dist, pathname.endsWith('/') ? pathname + 'index.html'
    : path.extname(pathname) ? pathname : pathname + '.html')
  if (!file.startsWith(dist + path.sep)) return route.abort()

  if (pauseHome && /^\/assets\/(ko_)?index\.md\.[^/]+\.lean\.js$/.test(pathname)) {
    // Pausing module evaluation lets VitePress install its click handler
    // while Vue still has to mount the server-rendered homepage.
    const source = await readFile(file, 'utf8')
    return route.fulfill({
      contentType: 'text/javascript',
      body: 'await new Promise(resolve => { window.resumeHome = resolve })\n' + source,
    })
  }
  return route.fulfill({ path: file })
}

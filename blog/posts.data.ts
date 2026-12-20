import { createContentLoader } from 'vitepress'

export default createContentLoader(['blog/*.md', 'ko/blog/*.md'], {
  transform(rawData) {
    return rawData
      .filter((page) => page.url !== '/blog/' && page.url !== '/ko/blog/')
      .sort((a, b) => {
        const dateOrder = +new Date(b.frontmatter.date) - +new Date(a.frontmatter.date)
        return dateOrder || a.url.localeCompare(b.url)
      })
  },
})

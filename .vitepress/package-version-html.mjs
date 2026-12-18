import { NodeTypes, parse } from '@vue/compiler-dom'

// Cloudflare can mistake a dotted npm version for a mail domain. Match whole
// package pins, including quoted strings in highlighted examples.
const packagePin = /(^|\s|["']|&quot;|&#39;)((?:@[\w.-]+\/)?[\w-][\w.-]*@\d+\.\d+(?:\.\d+)?(?:-[\w-]+(?:\.[\w-]+)*)?)(?=$|\s|["']|&quot;|&#39;)/g

export function protectPackageVersions(html) {
  if (!/@\d+\.\d+/.test(html)) return html

  // Use source offsets so attributes, escaped examples and Vue's hydration
  // payload stay byte-for-byte intact. Only opt out individual code tokens.
  const document = parse(html, { comments: true, delimiters: ['\0', '\0'] })
  let output = ''
  let cursor = 0
  let emailOff = false

  function visit(node, inCode) {
    if (node.type === NodeTypes.COMMENT) {
      if (node.content === 'email_off') emailOff = true
      if (node.content === '/email_off') emailOff = false
    } else if (node.type === NodeTypes.ELEMENT) {
      if (['script', 'style', 'template'].includes(node.tag)) return
      for (const child of node.children) visit(child, inCode || node.tag === 'code')
    } else if (node.type === NodeTypes.TEXT && inCode && !emailOff) {
      const { source, start, end } = node.loc
      const protectedText = source.replace(packagePin, '$1<!--email_off-->$2<!--/email_off-->')
      if (protectedText === source) return
      output += html.slice(cursor, start.offset) + protectedText
      cursor = end.offset
    }
  }

  for (const child of document.children) visit(child, false)
  return output + html.slice(cursor)
}

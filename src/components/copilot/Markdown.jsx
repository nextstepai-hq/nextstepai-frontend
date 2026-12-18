import { Fragment, memo, useState } from 'react'
import { Check, Copy } from 'lucide-react'

/*
 * Minimal, safe Markdown renderer for Copilot replies.
 * Builds React elements only (never innerHTML), so model output cannot inject
 * markup or scripts. Supports headings, paragraphs, bold/italic, inline code,
 * fenced code blocks (with copy), ordered/unordered and nested lists,
 * blockquotes, tables, horizontal rules and http(s)/mailto links. An unclosed
 * code fence (while a reply is still streaming) renders as a code block.
 */

const SAFE_URL = /^(https?:\/\/|mailto:)/i

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback for browsers/iframes without the async clipboard API.
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

const CodeBlock = ({ code, lang }) => {
  const [copied, setCopied] = useState(false)
  const onCopy = async () => {
    if (await copyText(code)) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }
  return (
    <div className="copilot-code">
      <div className="copilot-code__bar">
        <span>{lang || 'code'}</span>
        <button type="button" onClick={onCopy} className="copilot-code__copy" aria-label={copied ? 'Code copied' : 'Copy code'}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  )
}

/* ---------- inline ---------- */

// Source only: renderInline recurses (bold/italic), so each call needs its own
// RegExp instance. A shared /g regex would have its lastIndex reset by the
// inner call and the outer loop would rescan forever.
const INLINE_SOURCE = /(`[^`\n]+`)|(\*\*(?:[^*\n]|\*(?!\*))+?\*\*)|(\*(?![\s*])(?:\*\*[^*\n]+\*\*|[^*\n])+?\*(?!\*)|(?<![\w])_[^_\n]+_(?![\w]))|(\[[^\]\n]+\]\([^)\s]+\))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/

const renderInline = (text, keyPrefix = 'i') => {
  const out = []
  let last = 0
  const pattern = new RegExp(INLINE_SOURCE.source, 'g')
  let match
  let n = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index))
    const token = match[0]
    const key = `${keyPrefix}-${n++}`
    if (match[1]) {
      out.push(<code key={key} className="copilot-inline-code">{token.slice(1, -1)}</code>)
    } else if (match[2]) {
      out.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>)
    } else if (match[3]) {
      out.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>)
    } else if (match[4]) {
      const [, label, href] = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) || []
      out.push(SAFE_URL.test(href || '')
        ? <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow">{label}</a>
        : label)
    } else if (match[5]) {
      out.push(<a key={key} href={token} target="_blank" rel="noopener noreferrer nofollow">{token}</a>)
    }
    last = match.index + token.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/* ---------- blocks ---------- */

const LIST_ITEM = /^(\s*)([-*+]|\d{1,3}[.)])\s+(.*)$/
const indentOf = (line) => line.match(/^\s*/)[0].replace(/\t/g, '  ').length

const parseList = (lines, start, baseIndent) => {
  const ordered = /\d/.test(lines[start].match(LIST_ITEM)[2])
  const items = []
  let i = start
  while (i < lines.length) {
    const line = lines[i]
    const m = line.match(LIST_ITEM)
    if (m && indentOf(line) === baseIndent) {
      items.push({ text: m[3], children: [] })
      i += 1
      continue
    }
    if (m && indentOf(line) > baseIndent && items.length) {
      const nested = parseList(lines, i, indentOf(line))
      items[items.length - 1].children.push(nested.node)
      i = nested.next
      continue
    }
    if (line.trim() !== '' && indentOf(line) > baseIndent && items.length) {
      items[items.length - 1].text += ` ${line.trim()}`
      i += 1
      continue
    }
    break
  }
  const startNumber = ordered ? parseInt(lines[start].match(LIST_ITEM)[2], 10) : undefined
  return { node: { type: ordered ? 'ol' : 'ul', items, start: startNumber }, next: i }
}

const splitRow = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())
const isTableSeparator = (line) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line)

export const parseBlocks = (source) => {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const fence = line.match(/^\s*```\s*([\w+#.-]*)/)
    if (fence) {
      const code = []
      i += 1
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        code.push(lines[i])
        i += 1
      }
      i += 1 // closing fence (or end of a still-streaming reply)
      blocks.push({ type: 'code', lang: fence[1], code: code.join('\n') })
      continue
    }
    if (line.trim() === '') { i += 1; continue }
    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].replace(/\s*#+\s*$/, '') })
      i += 1
      continue
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { blocks.push({ type: 'hr' }); i += 1; continue }
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = splitRow(line)
      const rows = []
      i += 2
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitRow(lines[i]))
        i += 1
      }
      blocks.push({ type: 'table', header, rows })
      continue
    }
    if (/^\s*>/.test(line)) {
      const quote = []
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''))
        i += 1
      }
      blocks.push({ type: 'quote', children: parseBlocks(quote.join('\n')) })
      continue
    }
    if (LIST_ITEM.test(line)) {
      const { node, next } = parseList(lines, i, indentOf(line))
      blocks.push(node)
      i = next
      continue
    }
    const para = [line.trim()]
    i += 1
    while (
      i < lines.length && lines[i].trim() !== ''
      && !/^\s*```/.test(lines[i]) && !/^#{1,6}\s/.test(lines[i]) && !LIST_ITEM.test(lines[i]) && !/^\s*>/.test(lines[i])
    ) {
      para.push(lines[i].trim())
      i += 1
    }
    blocks.push({ type: 'p', text: para.join(' ') })
  }
  return blocks
}

const renderList = (node, key) => {
  const Tag = node.type
  return (
    <Tag key={key} start={node.type === 'ol' && node.start !== 1 ? node.start : undefined}>
      {node.items.map((item, index) => (
        <li key={`${key}-${index}`}>
          {renderInline(item.text, `${key}-${index}`)}
          {item.children.map((child, childIndex) => renderList(child, `${key}-${index}-${childIndex}`))}
        </li>
      ))}
    </Tag>
  )
}

const renderBlocks = (blocks, prefix = 'b') => blocks.map((block, index) => {
  const key = `${prefix}-${index}`
  switch (block.type) {
    case 'code':
      return <CodeBlock key={key} code={block.code} lang={block.lang} />
    case 'heading': {
      // # and ## -> h3, ### -> h4, deeper -> h5 (the page already has h1/h2).
      const Tag = `h${Math.min(5, Math.max(3, block.level + 1))}`
      return <Tag key={key}>{renderInline(block.text, key)}</Tag>
    }
    case 'hr':
      return <hr key={key} />
    case 'quote':
      return <blockquote key={key}>{renderBlocks(block.children, key)}</blockquote>
    case 'table':
      return (
        <div key={key} className="copilot-table" tabIndex={0} role="region" aria-label="Table">
          <table>
            <thead><tr>{block.header.map((cell, c) => <th key={c}>{renderInline(cell, `${key}-h${c}`)}</th>)}</tr></thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>{block.header.map((_, c) => <td key={c}>{renderInline(row[c] || '', `${key}-${r}-${c}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'ul':
    case 'ol':
      return renderList(block, key)
    default:
      return <p key={key}>{renderInline(block.text, key)}</p>
  }
})

const Markdown = ({ text }) => <Fragment>{renderBlocks(parseBlocks(text || ''))}</Fragment>

export default memo(Markdown)

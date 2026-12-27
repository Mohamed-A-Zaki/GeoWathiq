import { Fragment, type ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

const URL_PATTERN = /https?:\/\/[^\s<>"']+/gi
const TRAILING_PUNCTUATION = /[.,;:!?)\]}]+$/

function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function renderTextWithLinks(content: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let key = 0
  let match: RegExpExecArray | null

  URL_PATTERN.lastIndex = 0

  while ((match = URL_PATTERN.exec(content)) !== null) {
    const raw = match[0]
    const start = match.index
    const trimmed = raw.replace(TRAILING_PUNCTUATION, '')
    const trailing = raw.slice(trimmed.length)

    if (start > lastIndex) {
      nodes.push(
        <Fragment key={`text-${key++}`}>
          {content.slice(lastIndex, start)}
        </Fragment>,
      )
    }

    if (trimmed && isSafeHttpUrl(trimmed)) {
      nodes.push(
        <a
          key={`link-${key++}`}
          href={trimmed}
          target="_blank"
          rel="noopener noreferrer nofollow"
          data-slot="message-link"
          className="text-[var(--color-text-link)] underline underline-offset-4 [overflow-wrap:anywhere] [unicode-bidi:isolate] hover:text-[var(--color-text-link-hover)]"
        >
          {trimmed}
        </a>,
      )
    } else {
      nodes.push(<Fragment key={`raw-${key++}`}>{raw}</Fragment>)
    }

    if (trailing) {
      nodes.push(<Fragment key={`trail-${key++}`}>{trailing}</Fragment>)
    }

    lastIndex = start + raw.length
  }

  if (lastIndex < content.length) {
    nodes.push(
      <Fragment key={`text-${key}`}>{content.slice(lastIndex)}</Fragment>,
    )
  }

  return nodes
}

export interface MessageTextProps {
  content: string
  /** Optional inline trailing content, such as the streaming cursor. */
  trailing?: ReactNode
  className?: string
}

/**
 * Renders user or model message text safely as React text nodes: raw HTML is
 * never interpreted, line breaks and paragraphs are preserved with
 * `white-space: pre-wrap`, and only plain http/https URLs become external
 * links (DS-048).
 */
export function MessageText({
  content,
  trailing,
  className,
}: MessageTextProps) {
  return (
    <p
      data-slot="message-text"
      className={cn(
        'whitespace-pre-wrap break-words text-start text-[length:var(--text-md)] leading-[1.65] [overflow-wrap:anywhere]',
        className,
      )}
    >
      {renderTextWithLinks(content)}
      {trailing}
    </p>
  )
}

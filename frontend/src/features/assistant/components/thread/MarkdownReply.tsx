import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

function webUrl(value: string) {
  if (!/^https?:\/\//i.test(value)) return ''
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

const components: Components = {
  h1: ({ children }) => <h3 className="text-lg font-bold">{children}</h3>,
  h2: ({ children }) => <h4 className="text-base font-bold">{children}</h4>,
  h3: ({ children }) => <h5 className="font-semibold">{children}</h5>,
  h4: ({ children }) => <h6 className="font-semibold">{children}</h6>,
  h5: ({ children }) => <h6 className="font-semibold">{children}</h6>,
  h6: ({ children }) => <h6 className="font-semibold">{children}</h6>,
  a: ({ href, children }) =>
    href ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="text-[var(--color-primary-700)] underline underline-offset-2"
      >
        {children}
      </a>
    ) : (
      <>{children}</>
    ),
  img: ({ alt }) => <>{alt}</>,
  ul: ({ children }) => <ul className="list-disc ps-5">{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="list-decimal ps-5">
      {children}
    </ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-s-2 border-[var(--color-primary-600)] ps-3">
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div tabIndex={0} className="max-w-full overflow-x-auto">
      <table className="w-full border-collapse text-sm [&_th]:bg-[var(--color-surface-muted)] [&_th]:text-start [&_td]:border [&_th]:border [&_td]:p-2 [&_th]:p-2 [&_td]:min-w-24 [&_th]:min-w-24">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => <th scope="col">{children}</th>,
  pre: ({ children }) => (
    <pre
      tabIndex={0}
      dir="ltr"
      className="max-w-full overflow-x-auto rounded-md bg-[var(--color-surface-muted)] p-3 text-start whitespace-pre"
    >
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code className="rounded bg-[var(--color-surface-muted)] px-1 font-mono text-sm">
      {children}
    </code>
  ),
}
export function MarkdownReply({ content }: { content: string }) {
  return (
    <div className="min-w-0 max-w-full space-y-2 text-start text-[length:var(--text-md)] leading-[1.65] [overflow-wrap:anywhere]">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={components}
        urlTransform={webUrl}
        disallowedElements={['input']}
        skipHtml
      >
        {content}
      </Markdown>
    </div>
  )
}

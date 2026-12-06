import React from 'react'
import ReactMarkdown from 'react-markdown'
import { safeURL } from './safeURL'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'
import AppLink from './AppLink'
import timestampSupport from './Markdown.timestampSupport'

/*
 * Markdown body copy.
 *
 * `react-markdown` renders plain html, so the typography has to come from CSS
 * selectors rather than from inline utilities. These are `@apply`-free plain
 * rules that mirror the old component-level style block.
 */
const MARKDOWN_CLASSES = [
  '[&_a]:text-brand [&_a]:underline',
  '[&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3',
  '[&_blockquote]:text-ink-soft',
  '[&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:py-0.5',
  '[&_code]:font-mono [&_code]:text-[0.9em] [&_code]:text-ink',
  '[&_dl]:space-y-1',
  '[&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-bold',
  '[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold',
  '[&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-lg [&_h3]:font-semibold',
  '[&_hr]:my-4 [&_hr]:border-line',
  '[&_img]:max-w-full',
  '[&_li]:my-0.5',
  '[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6',
  '[&_p]:my-2',
  '[&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg',
  '[&_pre]:border [&_pre]:border-line [&_pre]:bg-surface-2 [&_pre]:p-3',
  '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-ink',
  '[&_table]:my-2 [&_table]:w-full [&_table]:border-collapse',
  '[&_td]:px-3 [&_td]:py-1 [&_td]:text-left',
  '[&_th]:px-3 [&_th]:py-1 [&_th]:text-left [&_th]:font-semibold',
  '[&_tr]:border-b [&_tr]:border-line',
  '[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6',
].join(' ')

function TableCell({ children, isHeader, align, ...rest }) {
  const content = React.Children.map(children, (c) =>
    ['<br>', '<br/>', '<br />'].includes(c) ? <br /> : c,
  )

  return (
    <td style={{ textAlign: align }} {...rest}>
      {content}
    </td>
  )
}

// Markdown accepts plain text to transform into styled html
// Typically it is wrapped in a <Typography component='div' /> component
export default function Markdown(props) {
  const { value, className, ...rest } = props
  if (!value) return null

  return (
    <ReactMarkdown
      className={
        className ? `${MARKDOWN_CLASSES} ${className}` : MARKDOWN_CLASSES
      }
      components={{
        td: TableCell,
        a: ({ node, inline, className, children, ...props }) => (
          <AppLink to={props.href} newTab {...props}>
            {children}
          </AppLink>
        ),
      }}
      remarkPlugins={[timestampSupport, remarkGfm, remarkBreaks]}
      allowElement={(element) => {
        if (
          element.tagName === 'a' &&
          element.children[0].type === 'text' &&
          !safeURL(element.properties.href, element.children[0].value)
        ) {
          element.type = 'text'
          element.value = `[${element.children[0].value}](${element.properties.href})`
          delete element.properties.href
        }

        return true
      }}
      {...rest}
    >
      {value}
    </ReactMarkdown>
  )
}

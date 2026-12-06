import React from 'react'
import { AutoFixHigh } from '../icons'
import { bracketMatching } from '@codemirror/language'
import { IconButton } from '../ui'
import CodeMirror from '@uiw/react-codemirror'
import { graphql as graphqlLang } from 'cm6-graphql'
import { buildClientSchema, getIntrospectionQuery, parse, print } from 'graphql'
import { gql, useQuery } from 'urql'
import { useTheme } from '../theme/useTheme'
import { EditorView } from '@codemirror/view'
import { nonce } from '../env'

const query = gql(getIntrospectionQuery())

export type GraphQLEditorProps = {
  value: string
  onChange: (value: string) => void
  minHeight?: string
  maxHeight?: string
  readOnly?: boolean
}

/*
 * CodeMirror's `theme` prop takes `'light' | 'dark'`; GoAlert's own `useTheme`
 * already resolves `'system'` for us, so `undefined` (i.e. CodeMirror's own
 * default) is only used when the app is following the OS.
 */
export default function GraphQLEditor(
  props: GraphQLEditorProps,
): React.ReactNode {
  const [q] = useQuery({ query })
  if (q.error) throw q.error
  const schema = buildClientSchema(q.data)
  const theme = useTheme()

  return (
    <div className='flex w-full items-start gap-1'>
      <div className='min-w-0 flex-1'>
        <CodeMirror
          value={props.value}
          theme={theme === 'system' ? undefined : theme}
          readOnly={props.readOnly}
          onChange={props.onChange}
          extensions={[
            EditorView.cspNonce.of(nonce),
            bracketMatching(),
            graphqlLang(schema),
          ]}
          minHeight={props.minHeight}
          maxHeight={props.maxHeight}
        />
      </div>
      {!props.readOnly && (
        <IconButton
          aria-label='Format query'
          onClick={() => {
            props.onChange(print(parse(props.value)) + '\n')
          }}
          title='Format query'
        >
          <AutoFixHigh aria-hidden />
        </IconButton>
      )}
    </div>
  )
}

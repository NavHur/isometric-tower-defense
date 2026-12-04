// Ported from fleet cop10 props-rule/fixtures.mjs; maxProps.test.ts lints each
// boundary form at the limit (ok/) and one above it (bad/).

const NEVER_REPORTED_PROPS = 12
const BASE_PROPS = 4

const names = (n: number, prefix = 'p') =>
  Array.from({ length: n }, (_, index) => `${prefix}${index + 1}`)
const members = (list: string[]) =>
  list.map((name) => `${name}: string`).join('; ')
const split = (n: number) => [names(BASE_PROPS, 'base'), names(n - BASE_PROPS)]
const svelte = (script: string) =>
  `<script lang="ts">\n${script}\n</script>\n\n<p>component</p>\n`
const astro = (frontmatter: string) =>
  `---\n${frontmatter}\n---\n\n<p>component</p>\n`
const IMPORT_REACT = `import React, { forwardRef, memo, type ComponentProps, type FC } from 'react'`

const reactForms: Record<string, (n: number) => string> = {
  'react-function-destructured.tsx': (n) =>
    `export function Card({ ${names(n).join(', ')} }: Record<string, string>) {\n  return <div>{p1}</div>\n}\n`,
  'react-function-type-literal.tsx': (n) =>
    `export function Card(props: { ${members(names(n))} }) {\n  return <div>{props.p1}</div>\n}\n`,
  'react-function-interface.tsx': (n) =>
    `interface CardProps { ${members(names(n))} }\nexport default function Card(props: CardProps) {\n  return <div>{props.p1}</div>\n}\n`,
  'react-default-exported-interface.tsx': (n) =>
    `export default interface CardProps { ${members(names(n))} }\nexport function Card(props: CardProps) {\n  return <div>{props.p1}</div>\n}\n`,
  'react-type-alias.tsx': (n) =>
    `export type CardProps = { ${members(names(n))} }\nexport function Card(props: CardProps) {\n  return <div>{props.p1}</div>\n}\n`,
  'react-intersection.tsx': (n) => {
    const [base, own] = split(n)
    return `${IMPORT_REACT}\ninterface Base { ${members(base)} }\ntype CardProps = Base & { ${members(own)} } & ComponentProps<'button'>\nexport function Card(props: CardProps) {\n  return <button {...props} />\n}\n`
  },
  'react-interface-extends.tsx': (n) => {
    const [base, own] = split(n)
    return `${IMPORT_REACT}\ninterface Base { ${members(base)} }\ninterface CardProps extends Base, ComponentProps<'div'> { ${members(own)} }\nexport function Card(props: CardProps) {\n  return <div {...props} />\n}\n`
  },
  'react-declaration-merging.tsx': (n) => {
    const [base, own] = split(n)
    return `interface CardProps { ${members(base)} }\ninterface CardProps { ${members(own)} }\nexport function Card(props: CardProps) {\n  return <div>{props.p1}</div>\n}\n`
  },
  'react-union.tsx': (n) =>
    `type CardProps = { kind: 'short' } | { ${members(names(n))} }\nexport function Card(props: CardProps) {\n  return <div>{props.kind}</div>\n}\n`,
  'react-readonly.tsx': (n) =>
    `interface CardProps { ${members(names(n))} }\nexport function Card(props: Readonly<CardProps>) {\n  return <div>{props.p1}</div>\n}\n`,
  'react-default-param.tsx': (n) =>
    `export function Card({ ${names(n).join(', ')} } = {} as Record<string, string>) {\n  return <div>{p1}</div>\n}\n`,
  'react-arrow.tsx': (n) =>
    `export const Card = ({ ${names(n).join(', ')} }: Record<string, string>) => <div>{p1}</div>\n`,
  'react-function-expression.tsx': (n) =>
    `export const Card = function ({ ${names(n).join(', ')} }: Record<string, string>) {\n  return <div>{p1}</div>\n}\n`,
  'react-memo.tsx': (n) =>
    `${IMPORT_REACT}\ninterface CardProps { ${members(names(n))} }\nexport const Card = memo((props: CardProps) => <div>{props.p1}</div>)\n`,
  'react-forward-ref.tsx': (n) =>
    `${IMPORT_REACT}\ninterface CardProps { ${members(names(n))} }\nexport const Card = forwardRef<HTMLDivElement, CardProps>((props, ref) => <div ref={ref}>{props.p1}</div>)\n`,
  'react-memo-forward-ref.tsx': (n) =>
    `${IMPORT_REACT}\nexport const Card = React.memo(React.forwardRef(function Card({ ${names(n).join(', ')} }: Record<string, string>, ref: React.Ref<HTMLDivElement>) {\n  return <div ref={ref}>{p1}</div>\n}))\n`,
  'react-fc.tsx': (n) =>
    `${IMPORT_REACT}\ninterface CardProps { ${members(names(n))} }\nexport const Card: FC<CardProps> = (props) => <div>{props.p1}</div>\n`,
  'react-rest-forwarded.tsx': (n) =>
    `${IMPORT_REACT}\ntype CardProps = ComponentProps<'button'> & { ${members(names(n))} }\nexport function Card({ ${names(n).join(', ')}, ...rest }: CardProps) {\n  return <button {...rest}>{p1}</button>\n}\n`,
}

const scriptForms: Record<string, (n: number) => string> = {
  'svelte5-destructured.svelte': (n) =>
    svelte(
      `  let { ${names(n).join(', ')}, ...rest }: Record<string, string> = $props()`,
    ),
  'svelte5-interface.svelte': (n) =>
    svelte(
      `  interface Props { ${members(names(n))} }\n  let props: Props = $props()`,
    ),
  'svelte5-intersection.svelte': (n) => {
    const [base, own] = split(n)
    return svelte(
      `  import type { HTMLButtonAttributes } from 'svelte/elements'\n  type Base = { ${members(base)} }\n  type Props = Base & HTMLButtonAttributes & { ${members(own)} }\n  let { base1, ...rest }: Props = $props()`,
    )
  },
  'svelte4-export-let.svelte': (n) =>
    svelte(
      names(n)
        .map((name) => `  export let ${name}: string`)
        .join('\n'),
    ),
  'astro-interface.astro': (n) =>
    astro(
      `interface Props { ${members(names(n))} }\nconst { p1 } = Astro.props`,
    ),
  'astro-type-alias.astro': (n) => {
    const [base, own] = split(n)
    return astro(
      `import type { HTMLAttributes } from 'astro/types'\ntype Base = { ${members(base)} }\ntype Props = Base & HTMLAttributes<'a'> & { ${members(own)} }\nconst { base1 } = Astro.props`,
    )
  },
}

/** Forms whose count must reach the limit: 0 reports at the limit, 1 just above it. */
export const boundaryForms = { ...reactForms, ...scriptForms }

const many = names(NEVER_REPORTED_PROPS)

/** Shapes the rule must never report, written once each into ok/. */
export const neverReported: Record<string, string> = {
  'external-props-only.tsx': `${IMPORT_REACT}\nexport function Button(props: ComponentProps<'button'>) {\n  return <button {...props} />\n}\n`,
  'lowercase-function.tsx': `export function helper({ ${many.join(', ')} }: Record<string, string>) {\n  return p1\n}\n`,
  'plain-module.ts': `export function Factory({ ${many.join(', ')} }: Record<string, string>) {\n  return p1\n}\n`,
  'pascal-non-function.tsx': `export const Config = { ${many
    .map((name) => `${name}: 1`)
    .join(', ')} }\n`,
  'svelte5-rest-only.svelte': svelte(
    `  import type { HTMLAttributes } from 'svelte/elements'\n  let { ...rest }: HTMLAttributes<HTMLDivElement> = $props()`,
  ),
  'astro-client-script.astro': `---\nconst { p1 } = Astro.props\n---\n\n<p>{p1}</p>\n<script>\n  interface Props { ${members(many)} }\n  export const value: Props | undefined = undefined\n</script>\n`,
  'svelte5-module-script-props.svelte': `<script lang="ts" module>\n  export interface Props { ${members(many)} }\n</script>\n\n<script lang="ts">\n  let props: Props = $props()\n</script>\n\n<p>{props.p1}</p>\n`,
  'astro-no-props.astro': astro(
    `type Other = { ${members(many)} }\nconst value: Other | undefined = undefined`,
  ),
}

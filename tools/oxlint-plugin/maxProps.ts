// Oxlint JS plugin rule `max-props`: at most `max` (default 8) application-defined
// props per UI component. Canonical source: fleet cop10 props-rule; max-props.mjs is
// generated from this file by build.mjs, so edit here.
// Vendored here with its type counting split into ./propsTypes.ts and restyled for
// this repo's lint; behavior unchanged, pinned by ../complexity/maxProps.test.ts.
//
// Counted forms, one report per component:
// - React (.tsx/.jsx): a PascalCase function declaration, or a PascalCase const bound to
//   an arrow/function expression, optionally wrapped in memo/forwardRef.
// - Svelte 5 (.svelte): `let { ... } = $props()`, or `let props: Props = $props()`.
// - Svelte 4 (.svelte): every `export let` declarator in the instance script.
// - Astro (.astro): `interface Props` or `type Props` in a frontmatter that reads Astro.props.
//
// Oxlint lints each .svelte/.astro <script> block as its own program, so a type declared
// in another block (a Svelte module script) is not seen, and counts as external.
//
// A component's count is the larger of its destructured names (a rest element excluded)
// and the members of its props type as far as this file declares them: type literals,
// local interfaces and type aliases, intersections (summed), unions (largest part),
// local `extends`, and Readonly/Partial/Required. Imported and library types such as
// ComponentProps<'button'> contribute nothing, so forwarded props are not counted.

import type { Context, ESTree, Rule } from 'vite-plus/lint/plugins'
import {
  collectTypes,
  countNamed,
  countType,
  lastSegment,
} from './propsTypes.ts'
import type { LocalTypes, MaybeType } from './propsTypes.ts'

type ComponentFunction = ESTree.Function | ESTree.ArrowFunctionExpression
type Param = ESTree.ParamPattern | undefined
interface Component {
  fn: ComponentFunction
  propsTypeHint: MaybeType
}
interface Reporter {
  types: LocalTypes
  check: (node: ESTree.Node, name: string, count: number) => void
}

const DEFAULT_MAXIMUM = 8
const COMPONENT_NAME = /^[A-Z]/u
const COMPONENT_TYPE_NAMES = new Set(['FC', 'FunctionComponent', 'VFC'])
const MEMO = 'memo'
const FORWARD_REF = 'forwardRef'
// forwardRef<Ref, Props>: the props type is the second type argument.
const FORWARD_REF_PROPS_ARGUMENT = 1

function configuredMaximum(context: Context) {
  const [options] = context.options
  if (typeof options !== 'object' || options === null || Array.isArray(options))
    return DEFAULT_MAXIMUM
  return typeof options.max === 'number' ? options.max : DEFAULT_MAXIMUM
}

// The binding a parameter or declarator id names, past a default value.
function bindingOf(param: Param | ESTree.BindingPattern) {
  return param?.type === 'AssignmentPattern' ? param.left : param
}

function destructuredCount(param: Param | ESTree.BindingPattern) {
  const binding = bindingOf(param)
  if (binding?.type !== 'ObjectPattern') return 0
  return binding.properties.filter((property) => property.type === 'Property')
    .length
}

function annotationOf(param: Param | ESTree.BindingPattern): MaybeType {
  const binding = bindingOf(param)
  if (binding === undefined || binding.type === 'TSParameterProperty')
    return undefined
  return binding.typeAnnotation?.typeAnnotation
}

function bindingCount(
  binding: Param | ESTree.BindingPattern,
  hint: MaybeType,
  types: LocalTypes,
) {
  const typed = Math.max(
    countType(annotationOf(binding), types, new Set()),
    countType(hint, types, new Set()),
  )
  return Math.max(destructuredCount(binding), typed)
}

function wrappedComponent(call: ESTree.CallExpression): Component | undefined {
  const callee = lastSegment(call.callee)
  if (callee !== MEMO && callee !== FORWARD_REF) return undefined
  const [first] = call.arguments
  const inner =
    first === undefined || first.type === 'SpreadElement'
      ? undefined
      : componentOf(first)
  if (inner === undefined) return undefined
  const ownHint =
    callee === FORWARD_REF
      ? call.typeArguments?.params[FORWARD_REF_PROPS_ARGUMENT]
      : undefined
  return { fn: inner.fn, propsTypeHint: inner.propsTypeHint ?? ownHint }
}

function componentOf(
  expression: ESTree.Expression | null,
): Component | undefined {
  if (
    expression?.type === 'ArrowFunctionExpression' ||
    expression?.type === 'FunctionExpression'
  )
    return { fn: expression, propsTypeHint: undefined }
  if (expression?.type === 'CallExpression') return wrappedComponent(expression)
  return undefined
}

// `const Foo: FC<Props> = ...` declares the props type on the binding.
function componentTypeArgument(id: ESTree.BindingIdentifier): MaybeType {
  const annotation = id.typeAnnotation?.typeAnnotation
  if (annotation?.type !== 'TSTypeReference') return undefined
  if (!COMPONENT_TYPE_NAMES.has(lastSegment(annotation.typeName)))
    return undefined
  return annotation.typeArguments?.params[0]
}

function checkFunctionDeclaration(reporter: Reporter, node: ESTree.Function) {
  if (node.id === null || !COMPONENT_NAME.test(node.id.name)) return
  reporter.check(
    node.id,
    node.id.name,
    bindingCount(node.params[0], undefined, reporter.types),
  )
}

function checkComponentDeclarator(
  reporter: Reporter,
  node: ESTree.VariableDeclarator,
) {
  if (node.id.type !== 'Identifier' || !COMPONENT_NAME.test(node.id.name))
    return
  const component = componentOf(node.init)
  if (component === undefined) return
  const hint = component.propsTypeHint ?? componentTypeArgument(node.id)
  reporter.check(
    node.id,
    node.id.name,
    bindingCount(component.fn.params[0], hint, reporter.types),
  )
}

function reactVisitor(reporter: Reporter) {
  return {
    FunctionDeclaration: (node: ESTree.Function) =>
      checkFunctionDeclaration(reporter, node),
    VariableDeclarator: (node: ESTree.VariableDeclarator) =>
      checkComponentDeclarator(reporter, node),
  }
}

function isRunesProps(node: ESTree.VariableDeclarator) {
  return (
    node.init?.type === 'CallExpression' &&
    lastSegment(node.init.callee) === '$props'
  )
}

function exportedLets(program: ESTree.Program) {
  return program.body.flatMap((statement) => {
    if (statement.type !== 'ExportNamedDeclaration') return []
    const { declaration } = statement
    return declaration?.type === 'VariableDeclaration' &&
      declaration.kind === 'let'
      ? declaration.declarations
      : []
  })
}

function svelteVisitor(reporter: Reporter, name: string) {
  return {
    'Program:exit'(program: ESTree.Program) {
      const lets = exportedLets(program)
      const [first] = lets
      if (first !== undefined) reporter.check(first, name, lets.length)
    },
    VariableDeclarator(node: ESTree.VariableDeclarator) {
      if (isRunesProps(node))
        reporter.check(
          node,
          name,
          bindingCount(node.id, undefined, reporter.types),
        )
    },
  }
}

function isAstroProps(node: ESTree.MemberExpression) {
  return (
    node.object.type === 'Identifier' &&
    node.object.name === 'Astro' &&
    lastSegment(node) === 'props'
  )
}

// Oxlint lints the frontmatter and each client <script> as separate programs; only the
// frontmatter can read Astro.props, so a `Props` type elsewhere is not the component's.
function astroVisitor(reporter: Reporter, name: string) {
  let readsProps = false
  return {
    MemberExpression(node: ESTree.MemberExpression) {
      readsProps ||= isAstroProps(node)
    },
    'Program:exit'() {
      const [first] = reporter.types.get('Props') ?? []
      const frontmatter = readsProps
      readsProps = false
      if (first === undefined || !frontmatter) return
      reporter.check(
        first,
        name,
        countNamed('Props', reporter.types, new Set()),
      )
    },
  }
}

function componentFileName(filename: string) {
  return filename.split(/[\\/]/u).pop() ?? filename
}

function visitorFor(filename: string, reporter: Reporter) {
  const name = componentFileName(filename)
  if (/\.[jt]sx$/u.test(filename)) return reactVisitor(reporter)
  if (filename.endsWith('.svelte')) return svelteVisitor(reporter, name)
  if (filename.endsWith('.astro')) return astroVisitor(reporter, name)
  return {}
}

export const maxProps: Rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Limit the application-defined props of each UI component.',
    },
    schema: [
      {
        type: 'object',
        properties: { max: { type: 'integer', minimum: 0 } },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const max = configuredMaximum(context)
    const reporter: Reporter = {
      types: new Map(),
      check(node, name, count) {
        if (count <= max) return
        context.report({
          node,
          message: `Component \`${name}\` has ${count} application-defined props, above the limit of ${max}.`,
        })
      },
    }
    return {
      Program(program: ESTree.Program) {
        reporter.types = collectTypes(program)
      },
      ...visitorFor(context.filename, reporter),
    }
  },
}

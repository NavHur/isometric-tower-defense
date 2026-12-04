// Ported from fleet cop10 props-rule; port local fixes back to the canonical copy.
// React-only: this repo has no Svelte or Astro sources, so those visitors are not ported.
// Counting semantics are pinned by ../complexity/maxProps.test.ts.

import type { Context, ESTree, Rule } from 'vite-plus/lint/plugins'
import { collectTypes, countType, lastSegment } from './propsTypes.ts'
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
// memo<Props>: the props type is the first type argument.
const MEMO_PROPS_ARGUMENT = 0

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
  const propsArgument =
    callee === FORWARD_REF ? FORWARD_REF_PROPS_ARGUMENT : MEMO_PROPS_ARGUMENT
  const ownHint = call.typeArguments?.params[propsArgument]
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

function visitorFor(filename: string, reporter: Reporter) {
  if (/\.[jt]sx$/u.test(filename)) return reactVisitor(reporter)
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

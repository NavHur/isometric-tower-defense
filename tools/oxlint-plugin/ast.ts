import type { RuleTester } from 'vite-plus/lint/plugins-dev'

// Derive the ESTree and rule contracts from Oxlint's public plugin testing API.
export type Rule = Parameters<RuleTester['run']>[1]
type Create = NonNullable<Rule['create']>
export type Context = Parameters<Create>[0]
export type AstNode = Parameters<NonNullable<ReturnType<Create>[string]>>[0]
export type NodeOf<T extends AstNode['type'], N = AstNode> = N extends AstNode
  ? T extends N['type']
    ? N
    : never
  : never
export type FunctionNode = NodeOf<
  'FunctionDeclaration' | 'FunctionExpression' | 'ArrowFunctionExpression'
>
export type LoopNode = NodeOf<
  | 'ForStatement'
  | 'ForInStatement'
  | 'ForOfStatement'
  | 'WhileStatement'
  | 'DoWhileStatement'
>
export type PropertyNode = NodeOf<
  'Property' | 'MethodDefinition' | 'PropertyDefinition'
>
export type IfNode = NodeOf<'IfStatement'>
export type LogicalNode = NodeOf<'LogicalExpression'>
export type FlowNode = NodeOf<
  'IfStatement' | 'ConditionalExpression' | 'SwitchStatement' | 'CatchClause'
>

const FUNCTIONS = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
])
const LOOPS = new Set([
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
])
const SKIPPED_KEYS = new Set([
  'parent',
  'loc',
  'range',
  'start',
  'end',
  'type',
  'leadingComments',
  'trailingComments',
])

const FLOW_NODES = new Set([
  'IfStatement',
  'ConditionalExpression',
  'SwitchStatement',
  'CatchClause',
])

function isAstNode(value: unknown): value is AstNode {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof value.type === 'string'
  )
}

function* childNodes(value: unknown) {
  const values: unknown[] = Array.isArray(value) ? value : [value]
  for (const item of values) {
    if (isAstNode(item)) yield item
  }
}

export function* children(node: AstNode) {
  for (const key of Object.keys(node)) {
    if (!SKIPPED_KEYS.has(key)) yield* childNodes(Reflect.get(node, key))
  }
}

export function enclosedByFunction({ parent }: AstNode) {
  for (let ancestor = parent; ancestor;) {
    if (isFunction(ancestor)) return true
    const { parent: next } = ancestor
    ancestor = next
  }
  return false
}

export function isFunction(node: AstNode): node is FunctionNode {
  return FUNCTIONS.has(node.type)
}

export function isLoop(node: AstNode): node is LoopNode {
  return LOOPS.has(node.type)
}

export function isFlowNode(node: AstNode): node is FlowNode {
  return FLOW_NODES.has(node.type)
}

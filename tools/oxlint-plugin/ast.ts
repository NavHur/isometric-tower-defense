import type { ESTree } from 'vite-plus/lint/plugins'

export type { Context, Rule } from 'vite-plus/lint/plugins'
export type AstNode = ESTree.Node
export type NodeOf<T extends AstNode['type'], N = AstNode> = N extends AstNode
  ? T extends N['type']
    ? N
    : never
  : never

const FUNCTION_TYPES = [
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
] as const
const LOOP_TYPES = [
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
  'WhileStatement',
  'DoWhileStatement',
] as const
const PROPERTY_TYPES = [
  'Property',
  'MethodDefinition',
  'PropertyDefinition',
] as const

export type FunctionNode = NodeOf<(typeof FUNCTION_TYPES)[number]>
export type LoopNode = NodeOf<(typeof LOOP_TYPES)[number]>
export type PropertyNode = NodeOf<(typeof PROPERTY_TYPES)[number]>
export type IfNode = NodeOf<'IfStatement'>
export type LogicalNode = NodeOf<'LogicalExpression'>

const FUNCTIONS = new Set<AstNode['type']>(FUNCTION_TYPES)
const LOOPS = new Set<AstNode['type']>(LOOP_TYPES)
const PROPERTIES = new Set<AstNode['type']>(PROPERTY_TYPES)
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

export function isProperty(node: AstNode): node is PropertyNode {
  return PROPERTIES.has(node.type)
}

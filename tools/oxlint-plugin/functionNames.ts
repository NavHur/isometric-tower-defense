import { isProperty } from './ast.ts'
import type { AstNode, FunctionNode, PropertyNode } from './ast.ts'

function identifierName(node: AstNode) {
  return node.type === 'Identifier' ? node.name : '<anonymous>'
}

function bindingName(parent: AstNode | null) {
  if (!parent) return '<anonymous>'
  if (parent.type === 'VariableDeclarator') return identifierName(parent.id)
  if (parent.type === 'AssignmentExpression') return identifierName(parent.left)
  if (isProperty(parent)) return propertyName(parent)
  return '<anonymous>'
}

function propertyName(parent: PropertyNode) {
  if (parent.computed) return '<anonymous>'
  const { key } = parent
  if (key.type === 'Identifier' || key.type === 'PrivateIdentifier')
    return key.name
  if (key.type === 'Literal') return String(key.value ?? '<anonymous>')
  return '<anonymous>'
}

export function functionName(node: FunctionNode) {
  if (node.id) return node.id.name
  return bindingName(node.parent)
}

// A method or object property's bare name refers to an outer binding,
// so only `this.` calls count as recursion there.
export function ownCallForms(node: FunctionNode) {
  const name = functionName(node)
  if (name === '<anonymous>') return new Set<string>()
  if (isProperty(node.parent)) {
    return new Set([`this.${name}`])
  }
  return new Set([name])
}

export function callForm(callee: AstNode) {
  if (callee.type === 'Identifier') return callee.name
  if (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.object.type === 'ThisExpression'
  ) {
    return `this.${callee.property.name}`
  }
  return null
}

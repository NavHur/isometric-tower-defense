import type { AstNode, FunctionNode, PropertyNode } from './ast.ts'

function identifierName(node: AstNode) {
  return node.type === 'Identifier' ? node.name : '<anonymous>'
}

function isProperty(node: AstNode): node is PropertyNode {
  return ['Property', 'MethodDefinition', 'PropertyDefinition'].includes(
    node.type,
  )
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

// Call forms that count as recursion for this function. A bare name inside a
// method or object property refers to an outer binding, so those recurse only
// through `this.`.
export function ownCallForms(node: FunctionNode) {
  const name = functionName(node)
  if (name === '<anonymous>') return new Set<string>()
  if (
    ['MethodDefinition', 'PropertyDefinition', 'Property'].includes(
      node.parent?.type,
    )
  ) {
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

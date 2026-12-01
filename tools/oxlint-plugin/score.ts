import { children, isFlowNode, isFunction, isLoop } from './ast.ts'
import type {
  AstNode,
  FlowNode,
  FunctionNode,
  IfNode,
  LogicalNode,
  LoopNode,
  NodeOf,
} from './ast.ts'
import { callForm, ownCallForms } from './functionNames.ts'

interface Frame {
  forms: Set<string>
  counted: boolean
}

// Operators of a logical chain in source order; `??` and non-logical nodes end it.
function chainOperators(
  node: AstNode,
  seen: WeakSet<AstNode>,
  operators: LogicalNode['operator'][] = [],
) {
  if (node.type !== 'LogicalExpression' || node.operator === '??')
    return operators
  seen.add(node)
  chainOperators(node.left, seen, operators)
  operators.push(node.operator)
  chainOperators(node.right, seen, operators)
  return operators
}

function runs(operators: LogicalNode['operator'][]) {
  return operators.filter(
    (operator, index) => operator !== operators[index - 1],
  ).length
}

class ComplexityScore {
  total = 0
  seenChains = new WeakSet<AstNode>()
  frames: Frame[] = []
  root: FunctionNode

  constructor(root: FunctionNode) {
    this.root = root
    this.walk(root, 0)
  }

  walkChildren(node: AstNode, nesting: number) {
    for (const child of children(node)) this.walk(child, nesting)
  }

  visitFunction(node: FunctionNode, nesting: number) {
    this.frames.push({ forms: ownCallForms(node), counted: false })
    this.walkChildren(node, node === this.root ? nesting : nesting + 1)
    this.frames.pop()
  }

  visitConditional(node: NodeOf<'ConditionalExpression'>, nesting: number) {
    this.total += 1 + nesting
    this.walk(node.test, nesting)
    this.walk(node.consequent, nesting + 1)
    this.walk(node.alternate, nesting + 1)
  }

  visitLoop(node: LoopNode, nesting: number) {
    this.total += 1 + nesting
    for (const child of children(node)) {
      this.walk(child, child === node.body ? nesting + 1 : nesting)
    }
  }

  visitSwitch(node: NodeOf<'SwitchStatement'>, nesting: number) {
    this.total += 1 + nesting
    this.walk(node.discriminant, nesting)
    for (const branch of node.cases) this.walkChildren(branch, nesting + 1)
  }

  visitCatch(node: NodeOf<'CatchClause'>, nesting: number) {
    this.total += 1 + nesting
    this.walk(node.param, nesting)
    this.walk(node.body, nesting + 1)
  }

  countLogicalChain(node: LogicalNode) {
    if (node.operator === '??' || this.seenChains.has(node)) return
    this.total += runs(chainOperators(node, this.seenChains))
  }

  countRecursion(node: NodeOf<'CallExpression' | 'NewExpression'>) {
    const frame = this.frames.at(-1)
    const form = callForm(node.callee)
    if (frame && !frame.counted && form !== null && frame.forms.has(form)) {
      frame.counted = true
      this.total += 1
    }
  }

  countJump(node: NodeOf<'BreakStatement' | 'ContinueStatement'>) {
    if (node.label) this.total += 1
  }

  visitFlow(node: FlowNode, nesting: number) {
    switch (node.type) {
      case 'IfStatement': {
        this.visitIf(node, nesting)
        break
      }
      case 'ConditionalExpression': {
        this.visitConditional(node, nesting)
        break
      }
      case 'SwitchStatement': {
        this.visitSwitch(node, nesting)
        break
      }
      case 'CatchClause': {
        this.visitCatch(node, nesting)
        break
      }
      default: {
        throw new Error('Unexpected flow node')
      }
    }
  }

  countFlatNode(node: AstNode) {
    if (node.type === 'LogicalExpression') this.countLogicalChain(node)
    else if (
      node.type === 'BreakStatement' ||
      node.type === 'ContinueStatement'
    )
      this.countJump(node)
    else if (node.type === 'CallExpression' || node.type === 'NewExpression')
      this.countRecursion(node)
  }

  walk(node: AstNode | null | undefined, nesting: number) {
    if (!node) return
    if (isFunction(node)) this.visitFunction(node, nesting)
    else if (isLoop(node)) this.visitLoop(node, nesting)
    else if (isFlowNode(node)) this.visitFlow(node, nesting)
    else {
      this.countFlatNode(node)
      this.walkChildren(node, nesting)
    }
  }

  visitIf(node: IfNode, nesting: number) {
    this.total += 1 + nesting
    this.walkIfBranches(node, nesting)
  }

  visitElseIf(node: IfNode, nesting: number) {
    this.total += 1
    this.walkIfBranches(node, nesting)
  }

  walkIfBranches(node: IfNode, nesting: number) {
    this.walk(node.test, nesting)
    this.walk(node.consequent, nesting + 1)
    if (node.alternate?.type === 'IfStatement') {
      this.visitElseIf(node.alternate, nesting)
      return
    }
    if (node.alternate) {
      this.total += 1
      this.walk(node.alternate, nesting + 1)
    }
  }
}

export function score(root: FunctionNode) {
  return new ComplexityScore(root).total
}

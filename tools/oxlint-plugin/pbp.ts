// Oxlint plugin `pbp`: SonarSource Cognitive Complexity v1.7, derived from fleet's
// pedro-best-practices oxlint-plugin/pbp.mjs at ee9727e; scores pinned by ../complexity/pbp.test.ts.
// Also carries `max-props`, the UI component props cap (./maxProps.ts).

import { enclosedByFunction } from './ast.ts'
import type { Context, FunctionNode, Rule } from './ast.ts'
import { functionName } from './functionNames.ts'
import { maxProps } from './maxProps.ts'
import { score } from './score.ts'

// SonarSource's default threshold, used when the rule is configured without `max`.
const DEFAULT_MAXIMUM = 15

function configuredMaximum(context: Context) {
  const [options] = context.options
  if (typeof options !== 'object' || options === null || Array.isArray(options))
    return DEFAULT_MAXIMUM
  return typeof options.max === 'number' ? options.max : DEFAULT_MAXIMUM
}

const cognitiveComplexity: Rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Cognitive Complexity of each top-level function, nested functions included.',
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
    function check(node: FunctionNode) {
      if (enclosedByFunction(node)) return
      const value = score(node)
      if (value > max) {
        context.report({
          node,
          message: `Function \`${functionName(node)}\` has cognitive complexity ${value}, above the limit of ${max}.`,
        })
      }
    }
    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    }
  },
}

const plugin = {
  meta: { name: 'pbp' },
  rules: { 'cognitive-complexity': cognitiveComplexity, 'max-props': maxProps },
}
export default plugin

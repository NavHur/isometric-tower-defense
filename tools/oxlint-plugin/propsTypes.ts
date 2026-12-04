// Props-type member counting for `max-props` (./maxProps.ts): how many members a props
// type has as far as this file (script block) declares it. Imported and library types
// count 0, so props forwarded from them are not application-defined.

import type { ESTree } from 'vite-plus/lint/plugins'

type TypeDeclaration =
  | ESTree.TSInterfaceDeclaration
  | ESTree.TSTypeAliasDeclaration
export type LocalTypes = Map<string, TypeDeclaration[]>
export type MaybeType = ESTree.TSType | null | undefined

const MEMBER_TYPES = new Set(['TSPropertySignature', 'TSMethodSignature'])
const PASS_THROUGH_UTILITIES = new Set(['Readonly', 'Partial', 'Required'])

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

// The name a type or callee reference ends in: `React.FC` -> `FC`.
export function lastSegment(node: ESTree.Node | null | undefined): string {
  if (node?.type === 'Identifier') return node.name
  if (node?.type === 'TSQualifiedName') return node.right.name
  if (node?.type === 'MemberExpression' && !node.computed)
    return lastSegment(node.property)
  return ''
}

function typeDeclarationOf(statement: ESTree.Statement) {
  const declaration =
    statement.type === 'ExportNamedDeclaration'
      ? statement.declaration
      : statement
  if (
    declaration?.type === 'TSInterfaceDeclaration' ||
    declaration?.type === 'TSTypeAliasDeclaration'
  )
    return declaration
  return null
}

export function collectTypes(program: ESTree.Program): LocalTypes {
  const types: LocalTypes = new Map()
  for (const statement of program.body) {
    const declaration = typeDeclarationOf(statement)
    if (declaration !== null) {
      const merged = types.get(declaration.id.name) ?? []
      types.set(declaration.id.name, [...merged, declaration])
    }
  }
  return types
}

function countMembers(members: ESTree.TSSignature[]) {
  return members.filter((member) => MEMBER_TYPES.has(member.type)).length
}

export function countType(
  type: MaybeType,
  types: LocalTypes,
  seen: ReadonlySet<string>,
): number {
  if (type?.type === 'TSTypeLiteral') return countMembers(type.members)
  if (type?.type === 'TSIntersectionType')
    return sum(type.types.map((part) => countType(part, types, seen)))
  if (type?.type === 'TSUnionType')
    return Math.max(
      0,
      ...type.types.map((part) => countType(part, types, seen)),
    )
  if (type?.type === 'TSParenthesizedType')
    return countType(type.typeAnnotation, types, seen)
  if (type?.type === 'TSTypeReference') return countReference(type, types, seen)
  return 0
}

function countReference(
  reference: ESTree.TSTypeReference,
  types: LocalTypes,
  seen: ReadonlySet<string>,
) {
  if (reference.typeName.type !== 'Identifier') return 0
  const { name } = reference.typeName
  if (PASS_THROUGH_UTILITIES.has(name))
    return countType(reference.typeArguments?.params[0], types, seen)
  return countNamed(name, types, seen)
}

export function countNamed(
  name: string,
  types: LocalTypes,
  seen: ReadonlySet<string>,
): number {
  const declarations = types.get(name)
  if (declarations === undefined || seen.has(name)) return 0
  const inner = new Set(seen).add(name)
  return sum(
    declarations.map((declaration) =>
      countDeclaration(declaration, types, inner),
    ),
  )
}

function countDeclaration(
  declaration: TypeDeclaration,
  types: LocalTypes,
  seen: ReadonlySet<string>,
) {
  if (declaration.type === 'TSTypeAliasDeclaration')
    return countType(declaration.typeAnnotation, types, seen)
  const inherited = declaration.extends.map((heritage) =>
    heritage.expression.type === 'Identifier'
      ? countNamed(heritage.expression.name, types, seen)
      : 0,
  )
  return countMembers(declaration.body.body) + sum(inherited)
}

/** What an element tells global.css about itself, to be laid out by. */
export type CustomProperties = Readonly<Record<`--${string}`, string | number>>

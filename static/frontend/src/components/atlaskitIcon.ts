/**
 * `@atlaskit/icon/core/*` ships only CommonJS: under Vite its default import is the module object
 * (`{ default: Icon }`), which React cannot render (error #130). Types do not show it.
 */
export const atlaskitIcon = <T>(imported: T): T =>
  (imported as T & { readonly default?: T }).default ?? imported;

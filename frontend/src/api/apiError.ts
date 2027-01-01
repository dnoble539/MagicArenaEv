export type ApiErrorKind =
  | 'notFound'
  | 'invalid'
  | 'conflict'
  | 'notConvertible'
  /** Netzwerk, 5xx oder eine Antwort, die sich nicht lesen lässt. */
  | 'unavailable'

const KIND_BY_STATUS = new Map<number, ApiErrorKind>([
  [400, 'invalid'],
  [404, 'notFound'],
  [409, 'conflict'],
  [422, 'notConvertible'],
])

export class ApiError extends Error {
  override readonly name = 'ApiError'

  constructor(
    readonly kind: ApiErrorKind,
    /** Texte des Servers, nicht übersetzt. */
    readonly details: readonly string[] = [],
    options?: ErrorOptions,
  ) {
    super(kind, options)
  }

  static fromStatus(status: number, details: readonly string[]): ApiError {
    return new ApiError(KIND_BY_STATUS.get(status) ?? 'unavailable', details)
  }
}

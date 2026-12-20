export class MLError extends Error {
  readonly code: string
  constructor(code: string, message: string) { super(message); this.name = 'MLError'; this.code = code }
}

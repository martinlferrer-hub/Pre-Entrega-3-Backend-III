import { ERROR_DICTIONARY } from './error-dictionary.js'
import { ERROR_CODES } from './error-codes.js'

export default class AppError extends Error {
  constructor(code, message, statusCode, details = undefined) {
    const definition = ERROR_DICTIONARY[code] ?? ERROR_DICTIONARY[ERROR_CODES.INTERNAL_ERROR]
    super(message ?? definition.message)
    this.name = 'AppError'
    this.code = ERROR_DICTIONARY[code] ? code : ERROR_CODES.INTERNAL_ERROR
    this.statusCode = statusCode ?? definition.status
    this.details = details
    this.isOperational = true
    Error.captureStackTrace?.(this, this.constructor)
  }
}

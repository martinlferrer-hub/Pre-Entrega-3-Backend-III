// Compatibilidad con imports anteriores. Preferir src/errors/app-error.js.
import AppError from '../errors/app-error.js'
import { ERROR_CODES } from '../errors/error-codes.js'

export default class LegacyAppError extends AppError {
  constructor(message, statusCode = 500) {
    const code = statusCode === 400 ? ERROR_CODES.VALIDATION_ERROR : ERROR_CODES.INTERNAL_ERROR
    super(code, message, statusCode)
  }
}

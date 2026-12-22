import AppError from '../errors/app-error.js'
import { ERROR_CODES } from '../errors/error-codes.js'

export default function notFoundMiddleware(req, res, next) {
  next(new AppError(ERROR_CODES.ROUTE_NOT_FOUND, `No existe ${req.method} ${req.originalUrl}.`, 404))
}

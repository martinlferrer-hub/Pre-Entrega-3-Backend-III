import mongoose from 'mongoose'
import AppError from '../errors/app-error.js'
import { ERROR_CODES } from '../errors/error-codes.js'
import { ERROR_DICTIONARY } from '../errors/error-dictionary.js'

export default function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error)

  let normalized = error
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    normalized = new AppError(ERROR_CODES.VALIDATION_ERROR, undefined, 400,
      error.errors ? Object.keys(error.errors) : undefined)
  } else if (error?.code === 11000) {
    normalized = new AppError(ERROR_CODES.DUPLICATE_RESOURCE, undefined, 409)
  } else if (error?.name === 'SyntaxError' && error?.status === 400 && 'body' in error) {
    normalized = new AppError(ERROR_CODES.VALIDATION_ERROR, 'El JSON enviado no tiene un formato válido.', 400)
  } else if (error?.name === 'MongoServerError' || error?.name === 'MongoNetworkError' || error?.name === 'MongoTimeoutError' || error?.name === 'MongooseServerSelectionError') {
    normalized = new AppError(ERROR_CODES.DATABASE_ERROR)
  } else if (!(error instanceof AppError)) {
    normalized = new AppError(ERROR_CODES.INTERNAL_ERROR)
  }

  const status = normalized.statusCode ?? ERROR_DICTIONARY[ERROR_CODES.INTERNAL_ERROR].status
  const body = {
    error: {
      code: normalized.code ?? ERROR_CODES.INTERNAL_ERROR,
      message: normalized.message,
      ...(normalized.details ? { details: normalized.details } : {})
    }
  }

  if (process.env.NODE_ENV !== 'production' && status >= 500) {
    body.error.debug = { name: error.name, message: error.message }
  }
  res.status(status).json(body)
}

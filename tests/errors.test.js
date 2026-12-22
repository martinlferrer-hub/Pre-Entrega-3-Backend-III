import test from 'node:test'
import assert from 'node:assert/strict'
import errorMiddleware from '../src/middlewares/error.middleware.js'
import AppError from '../src/errors/app-error.js'
import { ERROR_CODES } from '../src/errors/error-codes.js'

function invokeMiddleware(error) {
  const response = {
    statusCode: 200,
    payload: null,
    status(code) { this.statusCode = code; return this },
    json(body) { this.payload = body; return this }
  }
  errorMiddleware(error, {}, response, (nextError) => { throw nextError })
  return response
}

test('AppError produce formato uniforme y estado del diccionario', () => {
  const response = invokeMiddleware(new AppError(ERROR_CODES.INVALID_MOCK_QUANTITY))
  assert.equal(response.statusCode, 400)
  assert.deepEqual(response.payload, {
    error: {
      code: 'INVALID_MOCK_QUANTITY',
      message: 'qty debe ser un entero entre 1 y 100.'
    }
  })
})

test('error de clave duplicada se transforma en 409', () => {
  const response = invokeMiddleware({ code: 11000, name: 'MongoServerError', message: 'duplicate key' })
  assert.equal(response.statusCode, 409)
  assert.equal(response.payload.error.code, ERROR_CODES.DUPLICATE_RESOURCE)
})

test('error desconocido se oculta como error interno 500', () => {
  const previous = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  const response = invokeMiddleware(new Error('detalle privado'))
  if (previous === undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV = previous
  assert.equal(response.statusCode, 500)
  assert.equal(response.payload.error.code, ERROR_CODES.INTERNAL_ERROR)
  assert.equal(response.payload.error.debug, undefined)
})

test('error de base de datos se transforma en 503', () => {
  const response = invokeMiddleware({ name: 'MongoNetworkError', message: 'connection refused' })
  assert.equal(response.statusCode, 503)
  assert.equal(response.payload.error.code, ERROR_CODES.DATABASE_ERROR)
})

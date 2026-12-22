import { ERROR_CODES } from './error-codes.js'

export const ERROR_DICTIONARY = Object.freeze({
  [ERROR_CODES.VALIDATION_ERROR]: { status: 400, message: 'Los datos enviados no son válidos.' },
  [ERROR_CODES.INVALID_MOCK_QUANTITY]: { status: 400, message: 'qty debe ser un entero entre 1 y 100.' },
  [ERROR_CODES.USER_NOT_FOUND]: { status: 404, message: 'Usuario no encontrado.' },
  [ERROR_CODES.ORDER_NOT_FOUND]: { status: 404, message: 'Pedido no encontrado.' },
  [ERROR_CODES.INVALID_ORDER_STATUS]: { status: 400, message: 'El estado del pedido no es válido.' },
  [ERROR_CODES.RESOURCE_NOT_FOUND]: { status: 404, message: 'El recurso solicitado no existe.' },
  [ERROR_CODES.DUPLICATE_RESOURCE]: { status: 409, message: 'Ya existe un recurso con esos datos.' },
  [ERROR_CODES.DATABASE_ERROR]: { status: 503, message: 'No se pudo completar la operación en la base de datos.' },
  [ERROR_CODES.INTERNAL_ERROR]: { status: 500, message: 'Ocurrió un error interno del servidor.' },
  [ERROR_CODES.ROUTE_NOT_FOUND]: { status: 404, message: 'La ruta solicitada no existe.' }
})

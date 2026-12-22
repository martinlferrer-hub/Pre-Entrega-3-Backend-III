import { faker } from '@faker-js/faker'
import mongoose from 'mongoose'
import mocksRepository from '../repositories/mocks.repository.js'
import { USER_ROLES, ORDER_STATUS, DELIVERY_STATUS, PRIORITY } from '../constants/index.js'
import AppError from '../errors/app-error.js'
import { ERROR_CODES } from '../errors/error-codes.js'

const pick = (values) => faker.helpers.arrayElement(values)

const qtyValue = (value) => {
  const qty = Number(value ?? 5)
  if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
    throw new AppError(ERROR_CODES.INVALID_MOCK_QUANTITY)
  }
  return qty
}

const makeUser = (role, index) => ({
  _id: new mongoose.Types.ObjectId(),
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  email: `${faker.string.uuid()}-${index}@shipnow-test.com`,
  password: 'MockPassword-123',
  role,
  isAvailable: faker.datatype.boolean(),
  isMock: true
})

const makeOrder = (customerId, status = pick(Object.values(ORDER_STATUS))) => {
  const items = Array.from({ length: faker.number.int({ min: 1, max: 4 }) }, () => ({
    name: faker.commerce.productName(),
    quantity: faker.number.int({ min: 1, max: 5 }),
    price: Number(faker.commerce.price({ min: 10, max: 500 }))
  }))

  return {
    _id: new mongoose.Types.ObjectId(),
    customer: customerId,
    items,
    deliveryAddress: faker.location.streetAddress(),
    total: Number(items.reduce((sum, item) => sum + item.quantity * item.price, 0).toFixed(2)),
    status,
    priority: pick(Object.values(PRIORITY)),
    isMock: true
  }
}

const makeDelivery = (order, driver) => {
  let status
  let assignedDriver = driver?._id ?? null

  switch (order.status) {
    case ORDER_STATUS.IN_DELIVERY:
      status = DELIVERY_STATUS.IN_TRANSIT
      break
    case ORDER_STATUS.DELIVERED:
      status = DELIVERY_STATUS.DELIVERED
      break
    case ORDER_STATUS.CANCELLED:
      status = DELIVERY_STATUS.CANCELLED
      assignedDriver = null
      break
    default:
      status = assignedDriver ? DELIVERY_STATUS.ASSIGNED : DELIVERY_STATUS.PENDING
  }

  return {
    _id: new mongoose.Types.ObjectId(),
    order: order._id,
    driver: assignedDriver,
    status,
    priority: order.priority,
    isMock: true
  }
}

const needsDriver = (orderStatus) => [
  ORDER_STATUS.IN_DELIVERY,
  ORDER_STATUS.DELIVERED
].includes(orderStatus)

class MocksService {
  generateUsers(qty) {
    const count = qtyValue(qty)
    return Array.from({ length: count }, (_, i) =>
      makeUser(pick([USER_ROLES.USER, USER_ROLES.DRIVER, USER_ROLES.ADMIN]), i)
    )
  }

  generateDrivers(qty) {
    const count = qtyValue(qty)
    return Array.from({ length: count }, (_, i) => makeUser(USER_ROLES.DRIVER, i))
  }

  generatePreview(qty) {
    const count = qtyValue(qty)
    // El preview siempre incluye clientes y repartidores con IDs reales en memoria.
    const users = Array.from({ length: count }, (_, i) => makeUser(USER_ROLES.USER, i))
    const drivers = Array.from(
      { length: Math.max(1, Math.ceil(count / 3)) },
      (_, i) => makeUser(USER_ROLES.DRIVER, i)
    )

    const orders = Array.from({ length: count }, (_, i) => {
      const status = pick(Object.values(ORDER_STATUS))
      return makeOrder(users[i % users.length]._id, status)
    })

    const deliveries = orders.map((order, i) => {
      const driver = needsDriver(order.status)
        ? drivers[i % drivers.length]
        : (i % 2 === 0 ? drivers[i % drivers.length] : null)
      return makeDelivery(order, driver)
    })

    return { users, drivers, orders, deliveries }
  }

  async seed(qty) {
    const count = qtyValue(qty)
    const customers = Array.from({ length: count }, (_, i) => makeUser(USER_ROLES.USER, i))
    const drivers = Array.from(
      { length: Math.max(1, Math.ceil(count / 3)) },
      (_, i) => makeUser(USER_ROLES.DRIVER, i)
    )

    const insertedUsers = await mocksRepository.insertUsers([...customers, ...drivers])
    const customerDocs = insertedUsers.filter(user => user.role === USER_ROLES.USER)
    const driverDocs = insertedUsers.filter(user => user.role === USER_ROLES.DRIVER)

    const ordersData = Array.from({ length: count }, (_, i) =>
      makeOrder(customerDocs[i % customerDocs.length]._id)
    )
    const insertedOrders = await mocksRepository.insertOrders(ordersData)

    const deliveriesData = insertedOrders.map((order, i) => {
      const driver = needsDriver(order.status)
        ? driverDocs[i % driverDocs.length]
        : (i % 2 === 0 ? driverDocs[i % driverDocs.length] : null)
      return makeDelivery(order, driver)
    })
    const insertedDeliveries = await mocksRepository.insertDeliveries(deliveriesData)

    return {
      inserted: {
        users: insertedUsers.length,
        orders: insertedOrders.length,
        deliveries: insertedDeliveries.length
      },
      collections: ['users', 'orders', 'deliveries']
    }
  }

  async clear() {
    const deleted = await mocksRepository.clearMockData()
    return { message: 'Datos de prueba eliminados.', deleted }
  }
}

export default new MocksService()

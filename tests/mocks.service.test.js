import test from 'node:test'
import assert from 'node:assert/strict'
import service from '../src/services/mocks.service.js'
import mocksRepository from '../src/repositories/mocks.repository.js'
import { ORDER_STATUS } from '../src/constants/index.js'

test('preview genera entidades relacionadas y al menos un cliente y repartidor', () => {
  const qty = 10
  const { users, drivers, orders, deliveries } = service.generatePreview(qty)
  const userIds = new Set(users.map(user => String(user._id)))
  const driverIds = new Set(drivers.map(driver => String(driver._id)))
  const orderIds = new Set(orders.map(order => String(order._id)))

  assert.equal(users.length, qty)
  assert.ok(users.length > 0)
  assert.ok(drivers.length > 0)
  assert.equal(orders.length, qty)
  assert.equal(deliveries.length, qty)
  assert.ok(users.every(user => user.role === 'USER'))
  assert.ok(orders.every(order => userIds.has(String(order.customer))))
  assert.ok(deliveries.every(delivery => orderIds.has(String(delivery.order))))
  assert.ok(deliveries.every(delivery => !delivery.driver || driverIds.has(String(delivery.driver))))
})

test('preview mantiene coherencia entre estados de pedido y entrega', () => {
  const { orders, deliveries } = service.generatePreview(100)
  const deliveriesByOrder = new Map(deliveries.map(delivery => [String(delivery.order), delivery]))

  for (const order of orders) {
    const delivery = deliveriesByOrder.get(String(order._id))
    assert.ok(delivery)
    if (order.status === ORDER_STATUS.IN_DELIVERY) {
      assert.equal(delivery.status, 'IN_TRANSIT')
      assert.ok(delivery.driver)
    } else if (order.status === ORDER_STATUS.DELIVERED) {
      assert.equal(delivery.status, 'DELIVERED')
      assert.ok(delivery.driver)
    } else if (order.status === ORDER_STATUS.CANCELLED) {
      assert.equal(delivery.status, 'CANCELLED')
      assert.equal(delivery.driver, null)
    } else {
      assert.ok(['PENDING', 'ASSIGNED'].includes(delivery.status))
    }
  }
})

test('qty inválido responde con error 400', () => {
  assert.throws(() => service.generatePreview(0), error => error.statusCode === 400)
  assert.throws(() => service.generatePreview(101), error => error.statusCode === 400)
  assert.throws(() => service.generatePreview('abc'), error => error.statusCode === 400)
})

test('seed crea usuarios, pedidos y entregas en el orden esperado', async () => {
  const original = {
    insertUsers: mocksRepository.insertUsers,
    insertOrders: mocksRepository.insertOrders,
    insertDeliveries: mocksRepository.insertDeliveries
  }

  try {
    mocksRepository.insertUsers = async documents => documents
    mocksRepository.insertOrders = async documents => documents
    mocksRepository.insertDeliveries = async documents => documents

    const result = await service.seed(3)
    assert.deepEqual(result.inserted, { users: 4, orders: 3, deliveries: 3 })
    assert.deepEqual(result.collections, ['users', 'orders', 'deliveries'])
  } finally {
    mocksRepository.insertUsers = original.insertUsers
    mocksRepository.insertOrders = original.insertOrders
    mocksRepository.insertDeliveries = original.insertDeliveries
  }
})

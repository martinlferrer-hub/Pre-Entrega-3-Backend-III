import User from '../models/User.js'
import Order from '../models/Order.js'
import Delivery from '../models/Delivery.js'

class MocksRepository {
  async insertUsers(data) {
    return User.insertMany(data, { ordered: true })
  }

  async insertOrders(data) {
    return Order.insertMany(data, { ordered: true })
  }

  async insertDeliveries(data) {
    return Delivery.insertMany(data, { ordered: true })
  }

  async clearMockData() {
    // Solo elimina documentos marcados explícitamente como datos de prueba.
    const deletedDeliveries = await Delivery.deleteMany({ isMock: true })
    const deletedOrders = await Order.deleteMany({ isMock: true })
    const deletedUsers = await User.deleteMany({
      isMock: true,
      email: /@shipnow-test\.com$/
    })

    return {
      deliveries: deletedDeliveries.deletedCount,
      orders: deletedOrders.deletedCount,
      users: deletedUsers.deletedCount
    }
  }
}

export default new MocksRepository()

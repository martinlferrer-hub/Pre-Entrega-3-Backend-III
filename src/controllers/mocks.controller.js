import mocksService from '../services/mocks.service.js'
import asyncHandler from '../middlewares/async-handler.middleware.js'

class MocksController {
  getUsers = asyncHandler((req, res) => {
    res.json(mocksService.generateUsers(req.query.qty))
  })

  getDrivers = asyncHandler((req, res) => {
    res.json(mocksService.generateDrivers(req.query.qty))
  })

  getPreview = asyncHandler((req, res) => {
    res.json(mocksService.generatePreview(req.query.qty))
  })

  seed = asyncHandler(async (req, res) => {
    const result = await mocksService.seed(req.query.qty ?? req.body?.qty)
    res.status(201).json(result)
  })

  clear = asyncHandler(async (req, res) => {
    res.json(await mocksService.clear())
  })
}

export default new MocksController()

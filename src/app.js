import express from 'express'
import mocksRouter from './routes/mocks.routes.js'
import notFoundMiddleware from './middlewares/not-found.middleware.js'
import errorMiddleware from './middlewares/error.middleware.js'

const app = express()

app.use(express.json({ limit: '1mb' }))
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'ShipNow API' }))
app.use('/api/mocks', mocksRouter)
app.use(notFoundMiddleware)
app.use(errorMiddleware)

export default app

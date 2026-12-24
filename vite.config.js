import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const backendEnvironmentKeys = [
  'DATABASE_URL',
  'PAYSTACK_SECRET_KEY',
  'NEON_AUTH_JWKS_URL',
  'ADMIN_EMAILS',
]
const maxApiBodyBytes = 1024 * 1024

function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let tooLarge = false

    request.on('data', (chunk) => {
      if (tooLarge) return
      size += chunk.length
      if (size > maxApiBodyBytes) {
        tooLarge = true
        chunks.length = 0
        const error = new Error('Request body is too large.')
        error.statusCode = 413
        reject(error)
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (!tooLarge) resolve(Buffer.concat(chunks).toString('utf8'))
    })
    request.on('error', reject)
  })
}

function createVercelResponse(response) {
  return {
    setHeader(name, value) {
      response.setHeader(name, value)
      return this
    },
    status(statusCode) {
      response.statusCode = statusCode
      return this
    },
    json(body) {
      response.setHeader('Content-Type', 'application/json; charset=utf-8')
      response.end(JSON.stringify(body))
      return this
    },
  }
}

function localApiPlugin() {
  return {
    name: 'kf-local-api',
    apply: 'serve',
    async configureServer(server) {
      const [
        initialize,
        verify,
        track,
        location,
        adminEligibility,
        adminSession,
        adminOrders,
        adminOrderStatus,
      ] = await Promise.all([
        import('./api/payments/initialize.js'),
        import('./api/payments/verify.js'),
        import('./api/orders/track.js'),
        import('./api/orders/location.js'),
        import('./api/admin/eligibility.js'),
        import('./api/admin/session.js'),
        import('./api/admin/orders.js'),
        import('./api/admin/orders/status.js'),
      ])
      const handlers = new Map([
        ['/api/payments/initialize', initialize.default],
        ['/api/payments/verify', verify.default],
        ['/api/orders/track', track.default],
        ['/api/orders/location', location.default],
        ['/api/admin/eligibility', adminEligibility.default],
        ['/api/admin/session', adminSession.default],
        ['/api/admin/orders', adminOrders.default],
        ['/api/admin/orders/status', adminOrderStatus.default],
      ])

      server.middlewares.use(async (request, response, next) => {
        const requestUrl = new URL(request.url || '/', 'http://localhost')
        const handler = handlers.get(requestUrl.pathname)
        if (!handler) return next()

        try {
          request.query = Object.fromEntries(requestUrl.searchParams)
          request.body =
            request.method === 'GET' || request.method === 'HEAD'
              ? undefined
              : await readRequestBody(request)
          await handler(request, createVercelResponse(response))
        } catch (error) {
          const statusCode = error.statusCode === 413 ? 413 : 500
          if (statusCode === 500) {
            console.error('Local API handler failed.', error)
          }
          if (!response.headersSent) {
            response.statusCode = statusCode
            response.setHeader('Content-Type', 'application/json; charset=utf-8')
            response.end(
              JSON.stringify({
                error:
                  statusCode === 413
                    ? 'Request body is too large.'
                    : 'Internal server error.',
              })
            )
          } else {
            response.end()
          }
        }
      })
    },
  }
}

export default defineConfig(({ mode, command }) => {
  if (command === 'serve') {
    const localEnv = loadEnv(mode, process.cwd(), '')
    for (const key of backendEnvironmentKeys) {
      if (process.env[key] === undefined && localEnv[key] !== undefined) {
        process.env[key] = localEnv[key]
      }
    }
  }

  return {
    plugins: [react(), tailwindcss(), localApiPlugin()],
  }
})

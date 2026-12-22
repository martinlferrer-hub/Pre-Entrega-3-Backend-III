# ShipNow API — Pre-entrega Módulo 3: Manejo profesional de errores

Implementación de una capa común de errores para la API. Esta entrega parte de la Pre-entrega 2 corregida y conserva su módulo `/api/mocks`.

## Requisitos
- Node.js 20 o superior.
- MongoDB local o MongoDB Atlas.

## Instalación
```bash
git clone https://github.com/martinlferrer-hub/Pre-Entrega-3-Backend-III.git
cd Pre-Entrega-3-Backend-III
npm install
```

Crear `.env` desde `.env.example`:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux**
```bash
cp .env.example .env
```

Configurar `MONGODB_URI` y ejecutar:
```bash
npm run dev
```

## Estructura de errores

```text
src/
├── errors/
│   ├── app-error.js
│   ├── error-codes.js
│   └── error-dictionary.js
├── middlewares/
│   ├── async-handler.middleware.js
│   ├── error.middleware.js
│   └── not-found.middleware.js
├── controllers/
├── services/
├── repositories/
├── models/
├── routes/
└── app.js
```

- `AppError`: error personalizado de la aplicación. Recibe un código del diccionario y opcionalmente detalles.
- `error-codes.js`: catálogo de códigos identificadores.
- `error-dictionary.js`: define el estado HTTP y mensaje predeterminado de cada código.
- `async-handler.middleware.js`: deriva al middleware global los errores síncronos y asíncronos de los controllers.
- `error.middleware.js`: convierte errores de dominio, validaciones Mongoose, JSON mal formado, duplicados y fallas de conexión a MongoDB en una respuesta uniforme.
- `not-found.middleware.js`: deriva rutas inexistentes al mismo sistema.

Los controllers no construyen respuestas de error. Los services validan reglas de negocio y lanzan `AppError`; el middleware es el único que envía la respuesta final de error.

## Formato uniforme

Ejemplo de cantidad inválida:

```json
{
  "error": {
    "code": "INVALID_MOCK_QUANTITY",
    "message": "qty debe ser un entero entre 1 y 100."
  }
}
```

Los errores de validación pueden incluir `details`. En desarrollo, los errores inesperados 500 incluyen información `debug`; en producción se oculta para no exponer detalles internos.

## Diccionario implementado

| Código | HTTP | Uso |
|---|---:|---|
| `VALIDATION_ERROR` | 400 | Datos o JSON inválidos |
| `INVALID_MOCK_QUANTITY` | 400 | `qty` no es entero entre 1 y 100 |
| `USER_NOT_FOUND` | 404 | Usuario inexistente (disponible para services de usuarios) |
| `ORDER_NOT_FOUND` | 404 | Pedido inexistente (disponible para services de pedidos) |
| `INVALID_ORDER_STATUS` | 400 | Estado de pedido inválido |
| `RESOURCE_NOT_FOUND` | 404 | Recurso inexistente |
| `DUPLICATE_RESOURCE` | 409 | Clave duplicada, por ejemplo email |
| `DATABASE_ERROR` | 503 | Falla de conexión u operación de MongoDB |
| `INTERNAL_ERROR` | 500 | Error inesperado |
| `ROUTE_NOT_FOUND` | 404 | Ruta no registrada |

Los códigos de usuario/pedido/estado quedan definidos para que los services correspondientes los utilicen cuando esos módulos estén integrados. El ZIP de la Pre-entrega 2 suministrado contiene el módulo de mocks, modelos y health check; no incluye routers/controllers/services CRUD de usuarios o pedidos, por lo que no se inventaron esos endpoints en esta entrega.

## Probar el módulo de mocks

La cantidad es opcional (predeterminado 5) y debe ser un entero entre 1 y 100. También se valida en el service, no solo en el controller.

```bash
# Correcto: 200
curl "http://localhost:8080/api/mocks/preview?qty=2"

# Cantidad cero: 400
curl "http://localhost:8080/api/mocks/preview?qty=0"

# Cantidad negativa: 400
curl "http://localhost:8080/api/mocks/users?qty=-3"

# Texto en lugar de número: 400
curl "http://localhost:8080/api/mocks/drivers?qty=abc"

# Mayor al máximo: 400
curl -X POST "http://localhost:8080/api/mocks/seed?qty=101"

# JSON mal formado: 400
curl -X POST "http://localhost:8080/api/mocks/seed" \
  -H "Content-Type: application/json" \
  -d "{ qty: 3 }"

# Ruta inexistente: 404
curl "http://localhost:8080/api/no-existe"

# Seed correcto: 201 (requiere MongoDB disponible)
curl -X POST "http://localhost:8080/api/mocks/seed?qty=2"

# Borrar únicamente documentos mock: 200 (requiere MongoDB disponible)
curl -X DELETE "http://localhost:8080/api/mocks/seed"
```

Si MongoDB no está disponible durante el seed, el middleware devuelve `503 DATABASE_ERROR`. Los duplicados devuelven `409 DUPLICATE_RESOURCE`.

## Tests
```bash
npm test
```

Los tests incluidos verifican:
- Relaciones y coherencia del preview.
- Validación de cantidades inválidas.
- Orden de inserción simulado de seed.
- Formato y estado HTTP de errores personalizados.
- Conversión de duplicados, fallas de MongoDB y errores inesperados.

## Endpoints existentes

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/health` | Estado de la API |
| GET | `/api/mocks/users?qty=2` | Genera usuarios en memoria |
| GET | `/api/mocks/drivers?qty=2` | Genera repartidores en memoria |
| GET | `/api/mocks/preview?qty=5` | Genera datos relacionados en memoria |
| POST | `/api/mocks/seed?qty=10` | Inserta datos de prueba en MongoDB |
| DELETE | `/api/mocks/seed` | Elimina exclusivamente documentos con `isMock: true` |

## Arquitectura
`routes → controller → service → repository → models`.

El service aplica validaciones y reglas de negocio. El repository es la única capa del módulo mocks que accede a modelos. Los controllers delegan errores al middleware mediante `asyncHandler`. El middleware global se registra al final de `app.js`.

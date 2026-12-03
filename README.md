# BiblioUTP — Proyecto integral de JavaScript Avanzado

Sistema universitario de biblioteca. Este repositorio conserva los módulos de los avances anteriores y organiza las nuevas entregas siguiendo la estructura de referencia del curso, adaptada al dominio de BiblioUTP.

## Datos del proyecto

- **Dominio:** gestión de una biblioteca universitaria.
- **Proyecto:** BiblioUTP.
- **Integrantes:** completa aquí los nombres y apellidos de los integrantes del grupo.

## Estructura del proyecto

```text
BiblioUTP/
├── README.md
├── docs/
│   └── ROLES_Y_REGLAS.md
├── core-js/                 # Núcleo JavaScript reutilizable
│   ├── validadores.js
│   ├── modelos.js            # Usuario, Libro y Prestamo
│   ├── estadisticas.js       # map, filter, reduce, Map y Set
│   └── core.test.js          # node:test
├── api-mock/                # JSON Server, API REST de demostración
│   └── db.json
├── angular-admin/           # Panel de administración
├── react-estudiante/        # Portal del estudiante
├── vue-kiosko/              # Kiosko de disponibilidad
├── next-publico/            # Catálogo y consulta pública SSR
└── api-express/             # Backend real con Express, JWT y bcrypt (Avance 5)
```

En el Avance 5, `api-express/` reemplaza a `api-mock/` en el puerto `3000` manteniendo el mismo contrato REST y trasladando las validaciones y reglas de negocio al servidor.

## Funcionalidades por módulo

### `core-js/`
- Validaciones de correo institucional y código de estudiante.
- Clases `Usuario`, `Libro` y `Prestamo`.
- Reglas de negocio y estadísticas de libros y préstamos.
- Pruebas automatizadas con `node:test`.

### `api-mock/`
- API REST con JSON Server en `http://localhost:3000`.
- Recursos `/usuarios`, `/libros` y `/prestamos`.
- Soporta GET, POST, PUT, PATCH y DELETE.

### `angular-admin/` — administrador
- Login exclusivo para rol `admin`.
- Gestión CRUD de libros.
- Aprobación, rechazo y devolución de préstamos mediante `PATCH`.
- Control de disponibilidad y validación de reglas de negocio.
- Actualización automática de la lista de préstamos cada 15 segundos.

### `react-estudiante/` — Avances 2 y 3 / Semana 15
- Portal del estudiante con catálogo, detalle y solicitudes.
- Fetch API con `async/await` y comprobación de `response.ok` para catálogo y detalle.
- Instancia Axios con `baseURL` e interceptor de errores HTTP.
- Inicio de sesión consultando `GET /usuarios?correo=...`; la sesión se conserva en `localStorage`.
- Hook `useReservas(usuarioId)` centraliza consulta, creación y cancelación de solicitudes; los componentes no realizan directamente esas llamadas.
- Creación por `POST /prestamos` y cancelación por `DELETE /prestamos/:id` (solo solicitudes pendientes).
- Resumen de estados con Alova y botón para refrescar los datos.
- Estados de carga, error y lista vacía.
- Botón de actualización para reflejar aprobaciones o rechazos hechos desde Angular.

### `vue-kiosko/` — Avance 4 / Semana 16
- Kiosko público de disponibilidad de libros.
- Componentes `GrillaDisponibilidad` y `CeldaDisponibilidad` con props y eventos.
- Filtro por categoría con `v-model`.
- Estados visuales: disponible, último ejemplar y agotado.
- Carga inicial y actualización automática cada 30 segundos; el intervalo se limpia al desmontar el componente.

### `next-publico/` — Avance 4 / Semana 16
- Catálogo público renderizado en servidor en `/libros`.
- Detalle SSR en `/libros/[id]`, con préstamos aprobados del libro durante la semana actual.
- Consulta pública del estado por código en `/reserva/[codigo]` (por ejemplo, `/reserva/PRE-0001`); formulario de búsqueda en `/prestamo`.
- Metadata por página y pantalla 404 para libros o códigos inexistentes.
- Las páginas consultan la API desde el servidor usando endpoints públicos (`GET /libros`, `GET /libros/:id`, `GET /publico/prestamos/codigo/:codigo`, `GET /publico/libros/:id/prestamos-semana`) con `cache: no-store`.

### `api-express/` — Avance 5 / Semana 17
- Backend real con Express 4, arquitectura por capas (`routes/`, `controllers/`, `middlewares/`, `data/`) y persistencia en `src/data/db.json` mediante `fs/promises`.
- Autenticación real con `POST /auth/login`: compara contraseñas cifradas con `bcryptjs` y firma un JWT (`jsonwebtoken`, expiración `2h`) con `id` y `rol`.
- Middlewares propios: `registrarPeticion` (método, ruta, código HTTP y tiempo en ms), `verificarToken`, `soloAdmin` y `manejadorErrores` centralizado.
- Validación y reglas de negocio en el servidor reutilizando `core-js` (`validadores.js`, `modelos.js` y `estadisticas.js`), devolviendo códigos `400`, `401`, `403`, `404` y `409`.
- Integración con los 4 frontends: Angular envía el JWT mediante `authInterceptor` (`HttpInterceptorFn`); React lo envía mediante el interceptor de petición de Axios y `beforeRequest` de Alova; Vue y Next consumen únicamente endpoints públicos.
- Colección de pruebas para Thunder Client en `api-express/thunder-collection_BiblioUTP.json` y pruebas automatizadas en `api-express/tests/api.test.js`.

## Roles y cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@biblioutp.edu.pe` | `Admin123*` |
| Administrador | `biblioteca@biblioutp.edu.pe` | `Biblio2026*` |
| Estudiante | `u20231234@utp.edu.pe` | `Est123*` |
| Estudiante | `u20235678@utp.edu.pe` | `Est456*` |

El administrador administra el catálogo y procesa las solicitudes; no solicita préstamos. El estudiante consulta el catálogo, solicita préstamos y solo ve/cancela sus propias solicitudes pendientes. Las credenciales en texto plano son exclusivamente para la simulación académica; no deben utilizarse en producción.

## Requisitos

- Node.js 20 o 22 LTS.
- npm.
- Visual Studio Code.

## Instalación y ejecución

Abre cada módulo en una terminal distinta. Ejecuta `npm install` una vez dentro de cada carpeta.

### 1. Pruebas del núcleo

```bash
cd core-js
npm install
npm test
```

### 2. API Express (Avance 5 — reemplaza a `api-mock`)

```bash
cd api-express
npm install
npm test
npm start
```

API: `http://localhost:3000` (usa `npm run dev` para recarga automática con `--watch`).

*(Opcional para avances anteriores: `cd api-mock && npm install && npm run api` en el puerto 3000).*

### 3. Panel Angular

```bash
cd angular-admin
npm install
npm start
```

Abre `http://localhost:4200` e inicia sesión con la cuenta administradora.

### 4. Portal React

```bash
cd react-estudiante
npm install
npm run dev
```

Abre `http://localhost:5173` e inicia sesión con una cuenta estudiante.

### 5. Kiosko Vue

```bash
cd vue-kiosko
npm install
npm run dev
```

Abre `http://localhost:5174`.

### 6. Portal público Next.js

```bash
cd next-publico
npm install
npm run dev
```

Abre `http://localhost:3001`.

## Verificación de renderizado SSR

En Next.js abre `/libros` o `/libros/1` y utiliza **Ver código fuente de la página** (Ctrl+U en el navegador). El contenido principal debe aparecer en el HTML recibido del servidor.

## Orden recomendado para probar la integración (Avance 5)

1. Inicia `api-express` en el puerto `3000` y mantenlo abierto (no inicies `api-mock` al mismo tiempo).
2. Inicia Angular (`4200`), React (`5173`), Vue (`5174`) y Next (`3001`) en terminales separadas.
3. En React, inicia sesión como estudiante (`POST /auth/login` con JWT) y crea una solicitud (`POST /prestamos`).
4. Comprueba una regla de negocio en servidor (por ejemplo, solicitar un libro con `0` disponibles o superar 3 préstamos activos/pendientes devuelve `409 Conflict`).
5. En Angular, inicia sesión como administrador (`POST /auth/login` con JWT) y aprueba la solicitud (`PATCH /prestamos/:id`); la disponibilidad del libro se descuenta automáticamente en el servidor.
6. En React, entra a **Mis préstamos** y pulsa **Actualizar desde API** para ver el nuevo estado.
7. En Vue, verifica que la disponibilidad del libro cambió en el kiosko (actualización cada 30 s o manual).
8. En Next, abre el catálogo (`/libros`) o consulta el estado público del préstamo por código (`/reserva/PRE-0001`).
9. En Thunder Client, envía `GET /prestamos` sin cabecera `Authorization` para verificar la respuesta `401`.

## Variables opcionales

React y Vue aceptan `VITE_API_URL` (por defecto `http://localhost:3000`). Next acepta `BIBLIO_API_URL` o `NEXT_PUBLIC_API_URL` (por defecto `http://localhost:3000`).

## Pruebas y compilación

Ejecuta en cada módulo:

```bash
npm run build
```

En `core-js`, `api-express` y `react-estudiante` también puedes ejecutar `npm test`. No se incluyen carpetas `node_modules`; cada módulo instala sus dependencias de forma independiente.

## Comparación de tecnologías

| Tecnología | Uso en BiblioUTP | Ventaja principal |
|---|---|---|
| Fetch API | Catálogo y detalle React | API nativa del navegador, sin dependencia adicional |
| Axios | Login y operaciones de préstamos React | Instancia centralizada e interceptor de errores |
| Alova | Resumen de préstamos React | Gestión declarativa de solicitudes y estados |
| Angular | Administración | Formularios, rutas protegidas y gestión de catálogo/préstamos |
| Vue 3 | Kiosko de disponibilidad | Componentes reactivos y actualización periódica |
| Next.js | Portal público | Renderizado del lado del servidor y metadata por ruta |

## Alcance y seguridad

En `api-mock` (Avances 1–4) las credenciales se almacenan en texto plano con fines académicos porque JSON Server no aplica autorización real. En el Avance 5 (`api-express`), las contraseñas en `api-express/src/data/db.json` están cifradas con `bcryptjs`, los endpoints protegidos validan tokens JWT con expiración (`2h`) y rol (`admin` / `estudiante`), y todas las reglas de negocio se verifican en el servidor reutilizando `core-js`.

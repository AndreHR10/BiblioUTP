import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import jwt from "jsonwebtoken";
import { crearApp } from "../src/app.js";
import { DEFAULT_DB_PATH } from "../src/data/store.js";

let server;
let baseUrl;
let tempDir;
let tempDb;

let tokenAdmin;
let tokenEstudiante;

async function req(ruta, { method = "GET", token = null, body = null } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== null) headers["Content-Type"] = "application/json";

  const response = await fetch(`${baseUrl}${ruta}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  return { status: response.status, data };
}

before(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "biblioutp-api-test-"));
  tempDb = path.join(tempDir, "db.json");
  await copyFile(DEFAULT_DB_PATH, tempDb);

  const app = crearApp({ dbPath: tempDb, silenciarLogs: true });
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(tempDir, { recursive: true, force: true });
});

describe("API Express BiblioUTP - Avance 5", () => {
  test("POST /auth/login autentica con bcrypt y emite JWT con id, rol y expiración sin password", async () => {
    const resAdmin = await req("/auth/login", {
      method: "POST",
      body: { correo: "admin@biblioutp.edu.pe", password: "Admin123*" }
    });
    assert.equal(resAdmin.status, 200);
    assert.ok(resAdmin.data.token);
    assert.equal(resAdmin.data.usuario.rol, "admin");
    assert.equal(resAdmin.data.usuario.password, undefined);
    tokenAdmin = resAdmin.data.token;

    const decodificado = jwt.decode(tokenAdmin);
    assert.equal(decodificado.id, 1);
    assert.equal(decodificado.rol, "admin");
    assert.equal(decodificado.password, undefined);
    assert.ok(decodificado.exp > decodificado.iat);

    const resEst = await req("/auth/login", {
      method: "POST",
      body: { correo: "u20231234@utp.edu.pe", password: "Est123*" }
    });
    assert.equal(resEst.status, 200);
    assert.equal(resEst.data.usuario.rol, "estudiante");
    tokenEstudiante = resEst.data.token;
  });

  test("POST /auth/login rechaza contraseña incorrecta con 401 y datos faltantes con 400", async () => {
    const res401 = await req("/auth/login", {
      method: "POST",
      body: { correo: "u20231234@utp.edu.pe", password: "incorrecta" }
    });
    assert.equal(res401.status, 401);

    const res400 = await req("/auth/login", {
      method: "POST",
      body: { correo: "invalido", password: "" }
    });
    assert.equal(res400.status, 400);
    assert.ok(Array.isArray(res400.data.errores));
  });

  test("Endpoints públicos de catálogo y estadísticas funcionan sin token", async () => {
    const libros = await req("/libros?categoria=Programaci%C3%B3n");
    assert.equal(libros.status, 200);
    assert.ok(libros.data.length >= 3);

    const detalle = await req("/libros/1");
    assert.equal(detalle.status, 200);
    assert.equal(detalle.data.id, 1);

    const noExiste = await req("/libros/9999");
    assert.equal(noExiste.status, 404);

    const stats = await req("/estadisticas");
    assert.equal(stats.status, 200);
    assert.equal(stats.data.totalLibros, 8);
    assert.ok(stats.data.porEstado);
    assert.ok(Array.isArray(stats.data.ranking));

    const publicoCodigo = await req("/publico/prestamos/codigo/PRE-0001");
    assert.equal(publicoCodigo.status, 200);
    assert.equal(publicoCodigo.data.codigo, "PRE-0001");
    assert.equal(publicoCodigo.data.estudianteId, undefined);
  });

  test("Rutas protegidas devuelven 401 sin token y 403 si el rol no corresponde", async () => {
    const sinTokenPrestamos = await req("/prestamos");
    assert.equal(sinTokenPrestamos.status, 401);

    const sinTokenPost = await req("/prestamos", {
      method: "POST",
      body: { libroId: 1 }
    });
    assert.equal(sinTokenPost.status, 401);

    const estudianteCreaLibro = await req("/libros", {
      method: "POST",
      token: tokenEstudiante,
      body: {
        titulo: "Libro no autorizado",
        autor: "Autor",
        categoria: "Programación",
        ejemplares: 2,
        disponibles: 2
      }
    });
    assert.equal(estudianteCreaLibro.status, 403);

    const estudianteVeOtroPerfil = await req("/usuarios/1", {
      token: tokenEstudiante
    });
    assert.equal(estudianteVeOtroPerfil.status, 403);
  });

  test("CRUD de libros como admin valida con core-js y aplica regla 409 al eliminar con préstamos activos", async () => {
    const invalido = await req("/libros", {
      method: "POST",
      token: tokenAdmin,
      body: {
        titulo: "",
        autor: "Autor",
        categoria: "Redes",
        ejemplares: 1,
        disponibles: 5
      }
    });
    assert.equal(invalido.status, 400);
    assert.ok(invalido.data.errores.length >= 2);

    const creado = await req("/libros", {
      method: "POST",
      token: tokenAdmin,
      body: {
        titulo: "Node.js Design Patterns",
        autor: "Mario Casciaro",
        categoria: "Programación",
        editorial: "Packt",
        anio: 2020,
        isbn: "9781839214110",
        ejemplares: 3,
        disponibles: 3,
        estado: "activo"
      }
    });
    assert.equal(creado.status, 201);
    const libroId = creado.data.id;

    const editado = await req(`/libros/${libroId}`, {
      method: "PUT",
      token: tokenAdmin,
      body: {
        ...creado.data,
        ejemplares: 4,
        disponibles: 4
      }
    });
    assert.equal(editado.status, 200);
    assert.equal(editado.data.ejemplares, 4);

    // Estudiante crea solicitud sobre ese libro -> no se puede eliminar (409)
    const sol = await req("/prestamos", {
      method: "POST",
      token: tokenEstudiante,
      body: { libroId }
    });
    assert.equal(sol.status, 201);

    const deleteConPendiente = await req(`/libros/${libroId}`, {
      method: "DELETE",
      token: tokenAdmin
    });
    assert.equal(deleteConPendiente.status, 409);

    // Estudiante cancela su solicitud pendiente -> ahora sí se puede eliminar
    const cancel = await req(`/prestamos/${sol.data.id}`, {
      method: "DELETE",
      token: tokenEstudiante
    });
    assert.equal(cancel.status, 200);

    const delOk = await req(`/libros/${libroId}`, {
      method: "DELETE",
      token: tokenAdmin
    });
    assert.equal(delOk.status, 200);
  });

  test("Flujo completo de préstamo: solicitar (201), límite 3 (409), aprobar (descuenta stock), devolver (restaura stock)", async () => {
    // Libro 7 tiene 0 disponibles -> 409
    const agotado = await req("/prestamos", {
      method: "POST",
      token: tokenEstudiante,
      body: { libroId: 7 }
    });
    assert.equal(agotado.status, 409);

    // Crear 3 solicitudes válidas
    const s1 = await req("/prestamos", {
      method: "POST",
      token: tokenEstudiante,
      body: { libroId: 1 }
    });
    const s2 = await req("/prestamos", {
      method: "POST",
      token: tokenEstudiante,
      body: { libroId: 2 }
    });
    const s3 = await req("/prestamos", {
      method: "POST",
      token: tokenEstudiante,
      body: { libroId: 5 }
    });
    assert.equal(s1.status, 201);
    assert.equal(s2.status, 201);
    assert.equal(s3.status, 201);
    assert.match(s1.data.codigo, /^PRE-\d{4}$/);

    // 4ta solicitud supera el máximo de 3 -> 409
    const s4 = await req("/prestamos", {
      method: "POST",
      token: tokenEstudiante,
      body: { libroId: 6 }
    });
    assert.equal(s4.status, 409);

    // Admin aprueba s1 -> disponibles del libro 1 baja de 4 a 3
    const aprobada = await req(`/prestamos/${s1.data.id}`, {
      method: "PATCH",
      token: tokenAdmin,
      body: { estado: "aprobado" }
    });
    assert.equal(aprobada.status, 200);
    assert.equal(aprobada.data.estado, "aprobado");

    const libro1DespuesAprobar = await req("/libros/1");
    assert.equal(libro1DespuesAprobar.data.disponibles, 3);

    // Estudiante intenta cancelar préstamo ya aprobado -> 409
    const cancelarAprobado = await req(`/prestamos/${s1.data.id}`, {
      method: "DELETE",
      token: tokenEstudiante
    });
    assert.equal(cancelarAprobado.status, 409);

    // Admin registra devolución -> disponibles del libro 1 vuelve a 4
    const devuelto = await req(`/prestamos/${s1.data.id}`, {
      method: "PATCH",
      token: tokenAdmin,
      body: { estado: "devuelto" }
    });
    assert.equal(devuelto.status, 200);
    assert.equal(devuelto.data.estado, "devuelto");

    const libro1DespuesDevolver = await req("/libros/1");
    assert.equal(libro1DespuesDevolver.data.disponibles, 4);
  });
});

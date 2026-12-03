import { crearGeneradorCodigoPrestamo } from "../../../core-js/estadisticas.js";
import {
  Libro,
  Prestamo,
  maximoPrestamosActivos,
  validarSolicitudPrestamo
} from "../../../core-js/modelos.js";
import { esFecha } from "../../../core-js/validadores.js";
import { HttpError } from "../middlewares/manejadorErrores.js";

const fechaLocalHoy = () => {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

const siguienteCodigoPrestamo = (prestamos) => {
  const maxNumero = prestamos.reduce((max, p) => {
    const match = /^PRE-(\d+)$/i.exec(String(p.codigo ?? ""));
    if (!match) return max;
    const n = Number(match[1]);
    return n > max && n < 1_000_000 ? n : max;
  }, 0);

  const generar = crearGeneradorCodigoPrestamo("PRE");
  let codigo = generar();
  for (let i = 0; i < maxNumero; i += 1) {
    codigo = generar();
  }
  return codigo;
};

export const crearPrestamosController = (store) => ({
  listarPrestamos: async (req, res, next) => {
    try {
      const db = await store.leer();
      const estudianteQuery = req.query?.estudianteId;
      const libroQuery = req.query?.libroId;
      const estadoQuery = String(req.query?.estado ?? "").trim().toLowerCase();

      if (
        req.usuario.rol !== "admin" &&
        estudianteQuery !== undefined &&
        Number(estudianteQuery) !== Number(req.usuario.id)
      ) {
        throw new HttpError(
          403,
          "Un estudiante solo puede consultar sus propios préstamos."
        );
      }

      const lista = db.prestamos.filter((p) => {
        if (
          req.usuario.rol !== "admin" &&
          Number(p.estudianteId) !== Number(req.usuario.id)
        ) {
          return false;
        }
        if (
          req.usuario.rol === "admin" &&
          estudianteQuery !== undefined &&
          Number(p.estudianteId) !== Number(estudianteQuery)
        ) {
          return false;
        }
        if (libroQuery !== undefined && Number(p.libroId) !== Number(libroQuery)) {
          return false;
        }
        if (estadoQuery && String(p.estado).toLowerCase() !== estadoQuery) {
          return false;
        }
        return true;
      });

      return res.json(lista);
    } catch (err) {
      return next(err);
    }
  },

  obtenerPrestamo: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, "El identificador del préstamo no es válido.");
      }

      const db = await store.leer();
      const prestamo = db.prestamos.find((p) => Number(p.id) === id);
      if (!prestamo) {
        throw new HttpError(404, "Préstamo no encontrado.");
      }

      if (
        req.usuario.rol !== "admin" &&
        Number(prestamo.estudianteId) !== Number(req.usuario.id)
      ) {
        throw new HttpError(
          403,
          "No tienes permisos para consultar este préstamo."
        );
      }

      return res.json(prestamo);
    } catch (err) {
      return next(err);
    }
  },

  crearPrestamo: async (req, res, next) => {
    try {
      const libroId = Number(req.body?.libroId);
      const fechaSolicitud = req.body?.fechaSolicitud
        ? String(req.body.fechaSolicitud).trim()
        : fechaLocalHoy();

      const erroresEntrada = [];
      if (!Number.isInteger(libroId) || libroId <= 0) {
        erroresEntrada.push("Debes indicar un libroId válido.");
      }
      if (!esFecha(fechaSolicitud)) {
        erroresEntrada.push("La fechaSolicitud debe tener formato AAAA-MM-DD.");
      }
      if (erroresEntrada.length > 0) {
        throw new HttpError(400, erroresEntrada[0], erroresEntrada);
      }

      if (req.usuario.rol !== "estudiante") {
        throw new HttpError(403, "Solo un estudiante puede solicitar préstamos.");
      }

      const creado = await store.actualizar((db) => {
        const usuario = db.usuarios.find(
          (u) => Number(u.id) === Number(req.usuario.id)
        );
        if (!usuario) {
          throw new HttpError(404, "Usuario no encontrado.");
        }

        const libro = db.libros.find((l) => Number(l.id) === libroId);
        if (!libro) {
          throw new HttpError(404, "El libro solicitado no existe.");
        }

        const erroresRegla = validarSolicitudPrestamo({
          usuario,
          prestamos: db.prestamos,
          libro
        });
        if (erroresRegla.length > 0) {
          throw new HttpError(409, erroresRegla[0], erroresRegla);
        }

        const siguienteId =
          Math.max(0, ...db.prestamos.map((p) => Number(p.id) || 0)) + 1;

        const nuevo = new Prestamo({
          id: siguienteId,
          codigo: siguienteCodigoPrestamo(db.prestamos),
          libroId: libro.id,
          estudianteId: usuario.id,
          fechaSolicitud,
          fechaPrestamo: null,
          fechaDevolucion: null,
          estado: "pendiente"
        });

        const plano = { ...nuevo };
        db.prestamos.push(plano);
        return plano;
      });

      return res.status(201).json(creado);
    } catch (err) {
      return next(err);
    }
  },

  actualizarEstadoPrestamo: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, "El identificador del préstamo no es válido.");
      }

      const estado = String(req.body?.estado ?? "").trim();
      const { fechaPrestamo, fechaDevolucion } = req.body ?? {};

      const erroresEntrada = [];
      if (!["aprobado", "rechazado", "devuelto"].includes(estado)) {
        erroresEntrada.push(
          "El estado debe ser 'aprobado', 'rechazado' o 'devuelto'."
        );
      }
      if (fechaPrestamo && !esFecha(fechaPrestamo)) {
        erroresEntrada.push("La fechaPrestamo debe tener formato AAAA-MM-DD.");
      }
      if (fechaDevolucion && !esFecha(fechaDevolucion)) {
        erroresEntrada.push("La fechaDevolucion debe tener formato AAAA-MM-DD.");
      }
      if (erroresEntrada.length > 0) {
        throw new HttpError(400, erroresEntrada[0], erroresEntrada);
      }

      const actualizado = await store.actualizar((db) => {
        const idxPrestamo = db.prestamos.findIndex((p) => Number(p.id) === id);
        if (idxPrestamo === -1) {
          throw new HttpError(404, "Préstamo no encontrado.");
        }

        const actual = db.prestamos[idxPrestamo];
        const idxLibro = db.libros.findIndex(
          (l) => Number(l.id) === Number(actual.libroId)
        );
        if (idxLibro === -1) {
          throw new HttpError(404, "El libro asociado al préstamo no existe.");
        }

        const prestamoObj = new Prestamo(actual);
        const libroObj = new Libro(db.libros[idxLibro]);

        if (estado === "aprobado") {
          if (prestamoObj.estado !== "pendiente") {
            throw new HttpError(409, "Solo se aprueban solicitudes pendientes.");
          }

          const activos = db.prestamos.filter(
            (p) =>
              Number(p.estudianteId) === Number(actual.estudianteId) &&
              p.estado === "aprobado"
          ).length;
          if (activos >= maximoPrestamosActivos) {
            throw new HttpError(
              409,
              "El estudiante ya alcanzó el límite de 3 préstamos activos."
            );
          }

          if (!libroObj.tieneDisponibilidad) {
            throw new HttpError(
              409,
              "No se puede aprobar: el libro no tiene ejemplares disponibles."
            );
          }

          libroObj.prestar();
          prestamoObj.aprobar();
          prestamoObj.fechaPrestamo = fechaPrestamo || fechaLocalHoy();
        } else if (estado === "rechazado") {
          if (prestamoObj.estado !== "pendiente") {
            throw new HttpError(409, "Solo se rechazan solicitudes pendientes.");
          }
          prestamoObj.rechazar();
        } else if (estado === "devuelto") {
          if (prestamoObj.estado !== "aprobado") {
            throw new HttpError(
              409,
              "Solo se registran devoluciones de préstamos aprobados."
            );
          }
          if (libroObj.disponibles < libroObj.ejemplares) {
            libroObj.devolver();
          }
          prestamoObj.devolver(fechaDevolucion || fechaLocalHoy());
        }

        db.libros[idxLibro] = { ...libroObj };
        db.prestamos[idxPrestamo] = { ...prestamoObj };
        return db.prestamos[idxPrestamo];
      });

      return res.json(actualizado);
    } catch (err) {
      return next(err);
    }
  },

  eliminarPrestamo: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, "El identificador del préstamo no es válido.");
      }

      await store.actualizar((db) => {
        const idx = db.prestamos.findIndex((p) => Number(p.id) === id);
        if (idx === -1) {
          throw new HttpError(404, "Préstamo no encontrado.");
        }

        const prestamo = db.prestamos[idx];
        if (
          req.usuario.rol !== "admin" &&
          Number(prestamo.estudianteId) !== Number(req.usuario.id)
        ) {
          throw new HttpError(
            403,
            "No tienes permisos para cancelar esta solicitud."
          );
        }

        if (prestamo.estado !== "pendiente") {
          throw new HttpError(
            409,
            "Solo se pueden cancelar solicitudes en estado pendiente."
          );
        }

        db.prestamos.splice(idx, 1);
      });

      return res.json({ mensaje: "Solicitud cancelada correctamente." });
    } catch (err) {
      return next(err);
    }
  }
});

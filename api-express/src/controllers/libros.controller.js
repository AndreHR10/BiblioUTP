import { Libro } from "../../../core-js/modelos.js";
import { esISBN, validarLibro } from "../../../core-js/validadores.js";
import { HttpError } from "../middlewares/manejadorErrores.js";

const validarDatosCompletosLibro = (datos) => {
  const errores = validarLibro(datos);

  if (datos.isbn && String(datos.isbn).trim() && !esISBN(datos.isbn)) {
    errores.push("El ISBN debe tener 10 o 13 dígitos válidos.");
  }

  if (
    datos.anio !== null &&
    datos.anio !== undefined &&
    datos.anio !== "" &&
    (!Number.isInteger(Number(datos.anio)) ||
      Number(datos.anio) < 1000 ||
      Number(datos.anio) > 2100)
  ) {
    errores.push("El año debe estar entre 1000 y 2100.");
  }

  if (datos.estado && !["activo", "inactivo"].includes(datos.estado)) {
    errores.push("El estado del libro debe ser 'activo' o 'inactivo'.");
  }

  return errores;
};

export const crearLibrosController = (store) => ({
  listarLibros: async (req, res, next) => {
    try {
      const db = await store.leer();
      const q = String(req.query?.q ?? "").trim().toLowerCase();
      const categoria = String(req.query?.categoria ?? "").trim().toLowerCase();
      const estado = String(req.query?.estado ?? "").trim().toLowerCase();

      const resultado = db.libros.filter((libro) => {
        const coincideCategoria =
          !categoria || String(libro.categoria).toLowerCase() === categoria;
        const coincideEstado =
          !estado || String(libro.estado).toLowerCase() === estado;
        const coincideTexto =
          !q ||
          [libro.titulo, libro.autor, libro.categoria, libro.isbn].some((v) =>
            String(v ?? "").toLowerCase().includes(q)
          );
        return coincideCategoria && coincideEstado && coincideTexto;
      });

      return res.json(resultado);
    } catch (err) {
      return next(err);
    }
  },

  obtenerLibro: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, "El identificador del libro no es válido.");
      }

      const db = await store.leer();
      const libro = db.libros.find((l) => Number(l.id) === id);
      if (!libro) {
        throw new HttpError(404, "Libro no encontrado.");
      }

      return res.json(libro);
    } catch (err) {
      return next(err);
    }
  },

  crearLibro: async (req, res, next) => {
    try {
      const datos = req.body ?? {};
      const errores = validarDatosCompletosLibro(datos);
      if (errores.length > 0) {
        throw new HttpError(400, errores[0], errores);
      }

      const creado = await store.actualizar((db) => {
        const siguienteId =
          Math.max(0, ...db.libros.map((l) => Number(l.id) || 0)) + 1;

        const instancia = new Libro({
          id: siguienteId,
          titulo: String(datos.titulo).trim(),
          autor: String(datos.autor).trim(),
          categoria: String(datos.categoria).trim(),
          editorial: String(datos.editorial ?? "").trim(),
          anio:
            datos.anio !== null && datos.anio !== undefined && datos.anio !== ""
              ? Number(datos.anio)
              : null,
          isbn: String(datos.isbn ?? "").trim(),
          descripcion: String(datos.descripcion ?? "").trim(),
          ejemplares: Number(datos.ejemplares),
          disponibles: Number(datos.disponibles),
          estado: datos.estado || "activo"
        });

        const plano = { ...instancia };
        db.libros.push(plano);
        return plano;
      });

      return res.status(201).json(creado);
    } catch (err) {
      return next(err);
    }
  },

  actualizarLibro: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, "El identificador del libro no es válido.");
      }

      const datos = req.body ?? {};
      const errores = validarDatosCompletosLibro(datos);
      if (errores.length > 0) {
        throw new HttpError(400, errores[0], errores);
      }

      const actualizado = await store.actualizar((db) => {
        const indice = db.libros.findIndex((l) => Number(l.id) === id);
        if (indice === -1) {
          throw new HttpError(404, "Libro no encontrado.");
        }

        const instancia = new Libro({
          id,
          titulo: String(datos.titulo).trim(),
          autor: String(datos.autor).trim(),
          categoria: String(datos.categoria).trim(),
          editorial: String(datos.editorial ?? "").trim(),
          anio:
            datos.anio !== null && datos.anio !== undefined && datos.anio !== ""
              ? Number(datos.anio)
              : null,
          isbn: String(datos.isbn ?? "").trim(),
          descripcion: String(datos.descripcion ?? "").trim(),
          ejemplares: Number(datos.ejemplares),
          disponibles: Number(datos.disponibles),
          estado: datos.estado || db.libros[indice].estado || "activo"
        });

        const plano = { ...instancia };
        db.libros[indice] = plano;
        return plano;
      });

      return res.json(actualizado);
    } catch (err) {
      return next(err);
    }
  },

  parcharLibro: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, "El identificador del libro no es válido.");
      }

      const cambios = req.body ?? {};

      const actualizado = await store.actualizar((db) => {
        const indice = db.libros.findIndex((l) => Number(l.id) === id);
        if (indice === -1) {
          throw new HttpError(404, "Libro no encontrado.");
        }

        const combinado = {
          ...db.libros[indice],
          ...cambios,
          id
        };

        const errores = validarDatosCompletosLibro(combinado);
        if (errores.length > 0) {
          throw new HttpError(400, errores[0], errores);
        }

        const instancia = new Libro(combinado);
        const plano = { ...instancia };
        db.libros[indice] = plano;
        return plano;
      });

      return res.json(actualizado);
    } catch (err) {
      return next(err);
    }
  },

  eliminarLibro: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, "El identificador del libro no es válido.");
      }

      await store.actualizar((db) => {
        const indice = db.libros.findIndex((l) => Number(l.id) === id);
        if (indice === -1) {
          throw new HttpError(404, "Libro no encontrado.");
        }

        const tieneActivos = db.prestamos.some(
          (p) =>
            Number(p.libroId) === id &&
            ["pendiente", "aprobado"].includes(p.estado)
        );
        if (tieneActivos) {
          throw new HttpError(
            409,
            "No se puede eliminar el libro porque tiene solicitudes pendientes o préstamos aprobados."
          );
        }

        db.libros.splice(indice, 1);
      });

      return res.json({ mensaje: "Libro eliminado correctamente." });
    } catch (err) {
      return next(err);
    }
  }
});

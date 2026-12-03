import { HttpError } from "../middlewares/manejadorErrores.js";

function obtenerInicioSemana(fecha = new Date()) {
  const inicio = new Date(fecha);
  inicio.setHours(0, 0, 0, 0);
  const diasDesdeLunes = (inicio.getDay() + 6) % 7;
  inicio.setDate(inicio.getDate() - diasDesdeLunes);
  return inicio;
}

export const crearPublicoController = (store) => ({
  consultarPrestamoPorCodigo: async (req, res, next) => {
    try {
      const codigo = decodeURIComponent(String(req.params.codigo ?? ""))
        .trim()
        .toUpperCase();

      if (!codigo) {
        throw new HttpError(400, "Debes proporcionar un código de préstamo.");
      }

      const db = await store.leer();
      const prestamo = db.prestamos.find(
        (p) => String(p.codigo).toUpperCase() === codigo
      );

      if (!prestamo) {
        throw new HttpError(404, "No se encontró un préstamo con ese código.");
      }

      const libro = db.libros.find(
        (l) => Number(l.id) === Number(prestamo.libroId)
      );

      return res.json({
        id: prestamo.id,
        codigo: prestamo.codigo,
        libroId: prestamo.libroId,
        libroTitulo: libro?.titulo ?? null,
        fechaSolicitud: prestamo.fechaSolicitud,
        fechaPrestamo: prestamo.fechaPrestamo,
        fechaDevolucion: prestamo.fechaDevolucion,
        estado: prestamo.estado
      });
    } catch (err) {
      return next(err);
    }
  },

  prestamosSemanaLibro: async (req, res, next) => {
    try {
      const libroId = Number(req.params.id);
      if (!Number.isInteger(libroId) || libroId <= 0) {
        throw new HttpError(400, "El identificador del libro no es válido.");
      }

      const db = await store.leer();
      const libro = db.libros.find((l) => Number(l.id) === libroId);
      if (!libro) {
        throw new HttpError(404, "Libro no encontrado.");
      }

      const inicio = obtenerInicioSemana();
      const fin = new Date(inicio);
      fin.setDate(fin.getDate() + 7);

      const prestamosSemana = db.prestamos
        .filter((p) => {
          if (
            Number(p.libroId) !== libroId ||
            p.estado !== "aprobado" ||
            !p.fechaPrestamo
          ) {
            return false;
          }
          const fecha = new Date(`${p.fechaPrestamo}T00:00:00`);
          return fecha >= inicio && fecha < fin;
        })
        .map((p) => ({
          id: p.id,
          codigo: p.codigo,
          libroId: p.libroId,
          fechaPrestamo: p.fechaPrestamo,
          estado: p.estado
        }));

      return res.json(prestamosSemana);
    } catch (err) {
      return next(err);
    }
  }
});

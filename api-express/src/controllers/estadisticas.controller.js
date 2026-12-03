import {
  categoriasUnicas,
  contarLibrosPorCategoria,
  contarPrestamosPorEstado,
  rankingLibrosMasSolicitados
} from "../../../core-js/estadisticas.js";

export const crearEstadisticasController = (store) => ({
  obtenerEstadisticas: async (_req, res, next) => {
    try {
      const db = await store.leer();
      const porEstado = contarPrestamosPorEstado(db.prestamos);
      const porCategoria = contarLibrosPorCategoria(db.libros);
      const categorias = categoriasUnicas(db.libros);
      const ranking = rankingLibrosMasSolicitados(db.libros, db.prestamos).map(
        (libro) => ({
          id: libro.id,
          titulo: libro.titulo,
          categoria: libro.categoria,
          disponibles: libro.disponibles,
          ejemplares: libro.ejemplares,
          solicitudes: libro.solicitudes
        })
      );

      const totalEjemplares = db.libros.reduce(
        (acc, l) => acc + Number(l.ejemplares || 0),
        0
      );
      const totalDisponibles = db.libros.reduce(
        (acc, l) => acc + Number(l.disponibles || 0),
        0
      );

      return res.json({
        totalLibros: db.libros.length,
        totalEjemplares,
        totalDisponibles,
        totalPrestamos: db.prestamos.length,
        categorias,
        porEstado,
        porCategoria,
        ranking
      });
    } catch (err) {
      return next(err);
    }
  }
});

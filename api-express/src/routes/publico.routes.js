import { Router } from "express";

export const crearPublicoRoutes = (controller) => {
  const router = Router();
  router.get("/prestamos/codigo/:codigo", controller.consultarPrestamoPorCodigo);
  router.get("/libros/:id/prestamos-semana", controller.prestamosSemanaLibro);
  return router;
};

import { Router } from "express";

export const crearEstadisticasRoutes = (controller) => {
  const router = Router();
  router.get("/", controller.obtenerEstadisticas);
  return router;
};

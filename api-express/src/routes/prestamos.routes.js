import { Router } from "express";
import { soloAdmin, verificarToken } from "../middlewares/auth.js";

export const crearPrestamosRoutes = (controller) => {
  const router = Router();
  router.get("/", verificarToken, controller.listarPrestamos);
  router.get("/:id", verificarToken, controller.obtenerPrestamo);
  router.post("/", verificarToken, controller.crearPrestamo);
  router.patch("/:id", verificarToken, soloAdmin, controller.actualizarEstadoPrestamo);
  router.delete("/:id", verificarToken, controller.eliminarPrestamo);
  return router;
};

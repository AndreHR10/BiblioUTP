import { Router } from "express";
import { soloAdmin, verificarToken } from "../middlewares/auth.js";

export const crearLibrosRoutes = (controller) => {
  const router = Router();
  router.get("/", controller.listarLibros);
  router.get("/:id", controller.obtenerLibro);
  router.post("/", verificarToken, soloAdmin, controller.crearLibro);
  router.put("/:id", verificarToken, soloAdmin, controller.actualizarLibro);
  router.patch("/:id", verificarToken, soloAdmin, controller.parcharLibro);
  router.delete("/:id", verificarToken, soloAdmin, controller.eliminarLibro);
  return router;
};

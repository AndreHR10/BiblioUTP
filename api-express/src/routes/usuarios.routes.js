import { Router } from "express";
import { soloAdmin, verificarToken } from "../middlewares/auth.js";

export const crearUsuariosRoutes = (controller) => {
  const router = Router();
  router.get("/", verificarToken, soloAdmin, controller.listarUsuarios);
  router.get("/:id", verificarToken, controller.obtenerUsuarioPorId);
  return router;
};

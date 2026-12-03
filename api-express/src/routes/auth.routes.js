import { Router } from "express";

export const crearAuthRoutes = (controller) => {
  const router = Router();
  router.post("/login", controller.login);
  return router;
};

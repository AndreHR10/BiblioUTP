import express from "express";
import cors from "cors";
import { DEFAULT_DB_PATH, DataStore } from "./data/store.js";
import { registrarPeticion } from "./middlewares/registrarPeticion.js";
import {
  manejadorErrores,
  rutaNoEncontrada
} from "./middlewares/manejadorErrores.js";
import { crearAuthController } from "./controllers/auth.controller.js";
import { crearUsuariosController } from "./controllers/usuarios.controller.js";
import { crearLibrosController } from "./controllers/libros.controller.js";
import { crearPrestamosController } from "./controllers/prestamos.controller.js";
import { crearEstadisticasController } from "./controllers/estadisticas.controller.js";
import { crearPublicoController } from "./controllers/publico.controller.js";
import { crearAuthRoutes } from "./routes/auth.routes.js";
import { crearUsuariosRoutes } from "./routes/usuarios.routes.js";
import { crearLibrosRoutes } from "./routes/libros.routes.js";
import { crearPrestamosRoutes } from "./routes/prestamos.routes.js";
import { crearEstadisticasRoutes } from "./routes/estadisticas.routes.js";
import { crearPublicoRoutes } from "./routes/publico.routes.js";

export const crearApp = ({ dbPath = DEFAULT_DB_PATH, silenciarLogs = false } = {}) => {
  const app = express();
  const store = new DataStore(dbPath);

  app.use(cors());
  app.use(express.json());
  if (!silenciarLogs) {
    app.use(registrarPeticion);
  }

  app.get("/", (_req, res) => {
    res.json({
      servicio: "BiblioUTP API Express",
      estado: "activo",
      version: "1.0.0"
    });
  });

  app.use("/auth", crearAuthRoutes(crearAuthController(store)));
  app.use("/usuarios", crearUsuariosRoutes(crearUsuariosController(store)));
  app.use("/libros", crearLibrosRoutes(crearLibrosController(store)));
  app.use("/prestamos", crearPrestamosRoutes(crearPrestamosController(store)));
  app.use("/estadisticas", crearEstadisticasRoutes(crearEstadisticasController(store)));
  app.use("/publico", crearPublicoRoutes(crearPublicoController(store)));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
};

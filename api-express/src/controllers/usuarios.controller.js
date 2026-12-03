import { HttpError } from "../middlewares/manejadorErrores.js";

const sinPassword = ({ password: _password, ...seguro }) => seguro;

export const crearUsuariosController = (store) => ({
  listarUsuarios: async (req, res, next) => {
    try {
      const db = await store.leer();
      const correo = String(req.query?.correo ?? "").trim().toLowerCase();

      const lista = db.usuarios
        .filter((u) => !correo || u.correo.toLowerCase() === correo)
        .map(sinPassword);

      return res.json(lista);
    } catch (err) {
      return next(err);
    }
  },

  obtenerUsuarioPorId: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new HttpError(400, "El identificador de usuario no es válido.");
      }

      if (req.usuario.rol !== "admin" && Number(req.usuario.id) !== id) {
        throw new HttpError(
          403,
          "No tienes permisos para consultar el perfil de otro usuario."
        );
      }

      const db = await store.leer();
      const usuario = db.usuarios.find((u) => Number(u.id) === id);
      if (!usuario) {
        throw new HttpError(404, "Usuario no encontrado.");
      }

      return res.json(sinPassword(usuario));
    } catch (err) {
      return next(err);
    }
  }
});

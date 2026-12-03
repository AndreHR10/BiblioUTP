import bcrypt from "bcryptjs";
import { firmarToken } from "../middlewares/auth.js";
import { HttpError } from "../middlewares/manejadorErrores.js";

const esFormatoCorreo = (correo) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(correo ?? "").trim());

export const crearAuthController = (store) => ({
  login: async (req, res, next) => {
    try {
      const correo = String(req.body?.correo ?? "").trim();
      const password = String(req.body?.password ?? "");

      const errores = [];
      if (!esFormatoCorreo(correo)) {
        errores.push("Ingresa un correo electrónico válido.");
      }
      if (!password) {
        errores.push("La contraseña es obligatoria.");
      }
      if (errores.length > 0) {
        throw new HttpError(400, errores[0], errores);
      }

      const db = await store.leer();
      const usuario = db.usuarios.find(
        (u) => u.correo.toLowerCase() === correo.toLowerCase()
      );

      if (!usuario) {
        throw new HttpError(401, "Correo o contraseña incorrectos.");
      }

      const coincide = await bcrypt.compare(password, usuario.password);
      if (!coincide) {
        throw new HttpError(401, "Correo o contraseña incorrectos.");
      }

      const { password: _password, ...usuarioSeguro } = usuario;
      const token = firmarToken(usuarioSeguro);

      return res.json({
        token,
        usuario: usuarioSeguro
      });
    } catch (err) {
      return next(err);
    }
  }
});

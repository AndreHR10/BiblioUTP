import jwt from "jsonwebtoken";

const SECRETO = process.env.JWT_SECRETO ?? "biblioutp-secreto-academico-2026";
const EXPIRACION = process.env.JWT_EXPIRACION ?? "2h";

export const firmarToken = (usuario) =>
  jwt.sign(
    {
      id: usuario.id,
      rol: usuario.rol
    },
    SECRETO,
    { expiresIn: EXPIRACION }
  );

export const verificarToken = (req, res, next) => {
  const [tipo, token] = String(req.headers.authorization ?? "").split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({
      error: "Token requerido. Inicia sesión para continuar."
    });
  }

  try {
    req.usuario = jwt.verify(token, SECRETO);
    return next();
  } catch {
    return res.status(401).json({
      error: "Token inválido o vencido. Vuelve a iniciar sesión."
    });
  }
};

export const soloAdmin = (req, res, next) => {
  if (req.usuario?.rol !== "admin") {
    return res.status(403).json({
      error: "Acceso denegado: esta operación requiere rol administrador."
    });
  }
  return next();
};

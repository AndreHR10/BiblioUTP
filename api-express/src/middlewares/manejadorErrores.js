export class HttpError extends Error {
  constructor(status, message, detalles = null) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.detalles = detalles;
  }
}

export const rutaNoEncontrada = (req, res) => {
  res.status(404).json({
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
};

export const manejadorErrores = (err, req, res, _next) => {
  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({
      error: "El cuerpo de la petición no es un JSON válido."
    });
  }

  const status = err?.status ?? 500;
  if (status >= 500) {
    console.error("[api-express error]", err);
  }

  const payload = {
    error: err?.message ?? "Error interno del servidor."
  };
  if (Array.isArray(err?.detalles) && err.detalles.length > 0) {
    payload.errores = err.detalles;
  }

  return res.status(status).json(payload);
};

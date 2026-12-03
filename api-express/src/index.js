import { crearApp } from "./app.js";

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";

const app = crearApp();

app.listen(PORT, HOST, () => {
  console.log(`BiblioUTP api-express escuchando en http://localhost:${PORT}`);
});

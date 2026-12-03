import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_DB_PATH = path.join(__dirname, "db.json");

export class DataStore {
  constructor(dbPath = DEFAULT_DB_PATH) {
    this.dbPath = dbPath;
    this.cola = Promise.resolve();
  }

  async leer() {
    const contenido = await readFile(this.dbPath, "utf-8");
    return JSON.parse(contenido);
  }

  async guardar(db) {
    await writeFile(this.dbPath, JSON.stringify(db, null, 2) + "\n", "utf-8");
  }

  actualizar(operacion) {
    const siguiente = this.cola.then(async () => {
      const db = await this.leer();
      const resultado = await operacion(db);
      await this.guardar(db);
      return resultado;
    });
    this.cola = siguiente.catch(() => {});
    return siguiente;
  }
}

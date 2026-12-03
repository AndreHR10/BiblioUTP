const API_URL =
  process.env.BIBLIO_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3000";

export async function obtenerLibros() {
  const response = await fetch(`${API_URL}/libros`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("No se pudo consultar el catálogo de BiblioUTP.");
  }
  return response.json();
}

export async function obtenerLibro(id) {
  const response = await fetch(`${API_URL}/libros/${id}`, {
    cache: "no-store"
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error("No se pudo consultar el libro solicitado.");
  }
  return response.json();
}

export async function obtenerPrestamoPorCodigo(codigo) {
  const limpio = encodeURIComponent(String(codigo ?? "").trim().toUpperCase());
  const response = await fetch(`${API_URL}/publico/prestamos/codigo/${limpio}`, {
    cache: "no-store"
  });

  if (response.ok) {
    return response.json();
  }

  if (response.status === 404) {
    const cuerpo = await response.json().catch(() => ({}));
    if (cuerpo?.error) {
      return null;
    }
    // Respaldo compatible si se ejecuta contra api-mock (json-server)
    const fallback = await fetch(`${API_URL}/prestamos`, { cache: "no-store" });
    if (!fallback.ok) {
      throw new Error("No se pudo consultar el servicio de préstamos.");
    }
    const lista = await fallback.json();
    const codigoUpper = String(codigo ?? "").trim().toUpperCase();
    return (
      lista.find((item) => String(item.codigo).toUpperCase() === codigoUpper) ||
      null
    );
  }

  throw new Error("No se pudo consultar el servicio de préstamos.");
}

export async function obtenerPrestamosSemana(libroId) {
  const response = await fetch(
    `${API_URL}/publico/libros/${libroId}/prestamos-semana`,
    { cache: "no-store" }
  );

  if (response.ok) {
    return response.json();
  }

  if (response.status === 404) {
    const cuerpo = await response.json().catch(() => ({}));
    if (cuerpo?.error) {
      return [];
    }
    const fallback = await fetch(`${API_URL}/prestamos`, { cache: "no-store" });
    if (!fallback.ok) return [];
    return fallback.json();
  }

  return [];
}

export async function obtenerPrestamos() {
  const response = await fetch(`${API_URL}/prestamos`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("No se pudieron consultar los préstamos.");
  }
  return response.json();
}

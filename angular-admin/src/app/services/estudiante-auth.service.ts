import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface Estudiante {
  id: number;
  nombre: string;
  correo: string;
  codigo: string;
  rol: string;
}

interface LoginResponse {
  token: string;
  usuario: Estudiante;
}

@Injectable({
  providedIn: 'root'
})
export class EstudianteAuthService {
  private api = 'http://localhost:3000';
  private key = 'biblioutp_estudiante_session';
  private tokenKey = 'biblioutp_estudiante_token';

  constructor(private http: HttpClient) {}

  get estudiante(): Estudiante | null {
    const datos = sessionStorage.getItem(this.key);

    if (!datos) return null;

    try {
      return JSON.parse(datos);
    } catch {
      return null;
    }
  }

  get token(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  get estaAutenticado(): boolean {
    return this.estudiante?.rol === 'estudiante' && !!this.token;
  }

  async login(correo: string, password: string): Promise<string | null> {
    try {
      const { token, usuario } = await firstValueFrom(
        this.http.post<LoginResponse>(`${this.api}/auth/login`, {
          correo,
          password
        })
      );

      if (usuario.rol !== 'estudiante') {
        return 'Esta cuenta no pertenece a un estudiante.';
      }

      sessionStorage.setItem(this.key, JSON.stringify(usuario));
      sessionStorage.setItem(this.tokenKey, token);

      return null;

    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status !== 0) {
        return err.error?.error || 'Correo o contraseña incorrectos.';
      }
      return 'No se pudo conectar con el servidor.';
    }
  }

  logout(): void {
    sessionStorage.removeItem(this.key);
    sessionStorage.removeItem(this.tokenKey);
  }
}

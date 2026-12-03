import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Usuario } from '../models';

interface LoginResponse {
  token: string;
  usuario: Usuario;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly api = 'http://localhost:3000';
  private readonly key = 'biblioutp_admin_session';
  private readonly tokenKey = 'biblioutp_admin_token';

  constructor(private http: HttpClient) {}

  get usuario(): Usuario | null {
    const raw = sessionStorage.getItem(this.key);

    if (!raw) return null;

    try {
      return JSON.parse(raw) as Usuario;
    } catch {
      return null;
    }
  }

  get token(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  get estaAutenticado() {
    return this.usuario?.rol === 'admin' && !!this.token;
  }

  async login(correo: string, password: string): Promise<{ ok: boolean; mensaje: string }> {
    try {
      const { token, usuario } = await firstValueFrom(
        this.http.post<LoginResponse>(`${this.api}/auth/login`, {
          correo,
          password
        })
      );

      if (usuario.rol !== 'admin') {
        return {
          ok: false,
          mensaje: 'Acceso denegado: esta cuenta es de estudiante. El panel es exclusivo del administrador.'
        };
      }

      sessionStorage.setItem(this.key, JSON.stringify(usuario));
      sessionStorage.setItem(this.tokenKey, token);

      return {
        ok: true,
        mensaje: 'Bienvenido al panel administrativo.'
      };

    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status !== 0) {
        return {
          ok: false,
          mensaje: err.error?.error || 'Correo o contraseña incorrectos.'
        };
      }
      return {
        ok: false,
        mensaje: 'No se pudo conectar con la API. Verifica api-express en el puerto 3000.'
      };
    }
  }

  logout() {
    sessionStorage.removeItem(this.key);
    sessionStorage.removeItem(this.tokenKey);
  }
}

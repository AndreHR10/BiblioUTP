import { HttpInterceptorFn } from '@angular/common/http';

const ADMIN_TOKEN_KEY = 'biblioutp_admin_token';
const ESTUDIANTE_TOKEN_KEY = 'biblioutp_estudiante_token';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.url.includes('/auth/login')) {
    return next(req);
  }

  const esRutaEstudiante =
    typeof window !== 'undefined' &&
    window.location.pathname.startsWith('/estudiante');

  const token = esRutaEstudiante
    ? sessionStorage.getItem(ESTUDIANTE_TOKEN_KEY) ||
      sessionStorage.getItem(ADMIN_TOKEN_KEY)
    : sessionStorage.getItem(ADMIN_TOKEN_KEY) ||
      sessionStorage.getItem(ESTUDIANTE_TOKEN_KEY);

  if (!token) {
    return next(req);
  }

  const reqConToken = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(reqConToken);
};

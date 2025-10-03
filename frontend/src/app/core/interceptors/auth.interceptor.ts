import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpEvent, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ApiService } from '../../shared/services/api.service';

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const apiService = inject(ApiService);

  // Skip adding authorization header for auth endpoints
  const isAuthPath = /\/api\/v1\/auth\/(login|register|refresh)/.test(req.url);

  // Add authorization header if token exists and not an auth endpoint
  const accessToken = getAccessToken();
  const authReq = (!isAuthPath && accessToken) ? req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } }) : req;

  return next(authReq).pipe(
    tap(event => {
      if (event instanceof HttpResponse) {
        // Handle token refresh from response if needed
        const body: any = event.body;
        if (body?.accessToken) {
          localStorage.setItem('accessToken', body.accessToken);
        }
        if (body?.refreshToken) {
          localStorage.setItem('refreshToken', body.refreshToken);
        }
      }
    }),
    catchError(err => {
      if (err.status === 401) {
        // Token expired or invalid - logout user
        authService.logout();
      } else if (err.status === 403) {
        // Forbidden - user doesn't have permission
        console.error('Access forbidden:', err);
      }
      return throwError(() => err);
    })
  );
};

function getAccessToken(): string | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return localStorage.getItem('accessToken');
  }
  return null;
}
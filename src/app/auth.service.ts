import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface AuthUser {
  userID: number;
  fullName: string;
}

export interface LoginResponse {
  message: string;
  user: AuthUser;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);

  // Send login details to PHP, which verifies the password.
  login(email: string, password: string): Observable<LoginResponse> {
    const data = new FormData();
    data.append('email', email.trim());
    data.append('password', password);

    return this.http.post<LoginResponse>(
      '/LittleSteps/api/login.php',
      data,
      { withCredentials: true }
    );
  }
  // Ask PHP which user is currently logged in.
getCurrentUser(): Observable<{ user: AuthUser }> {
  return this.http.get<{ user: AuthUser }>(
    '/LittleSteps/api/me.php',
    { withCredentials: true }
  );
}
}
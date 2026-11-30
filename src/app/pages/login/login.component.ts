import { Component, DestroyRef, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  email = '';
  password = '';
  loading = false;
  error = '';
  success = '';

  login(form: NgForm): void {
    if (form.invalid || this.loading) {
      return;
    }

    this.loading = true;
    this.error = '';
    this.success = '';

    // PHP checks the credentials and creates the login session.
    this.auth.login(this.email, this.password)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => {
          this.success = `Welcome, ${response.user.fullName}!`;
          this.password = '';
          this.loading = false;
        },
        error: failure => {
          this.error = failure.status === 0
            ? 'Could not connect. Check that the servers are running.'
            : failure.error?.message || 'Could not log in.';

          this.loading = false;
        }
      });
  }
}
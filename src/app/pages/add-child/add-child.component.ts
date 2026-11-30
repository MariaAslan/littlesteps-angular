import { Component, DestroyRef, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ChildService } from '../../child.service';

@Component({
  selector: 'app-add-child',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './add-child.component.html',
  styleUrl: './add-child.component.css'
})
export class AddChildComponent {
  private readonly childService = inject(ChildService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  childName = '';
  birthDate = '';
  saving = false;
  error = '';

  // Validate the form before sending it to the PHP API.
  save(form: NgForm): void {
    if (form.invalid || this.saving) {
      return;
    }

    if (this.childName.trim() === '') {
      this.error = 'Please enter the child’s name.';
      return;
    }

    this.saving = true;
    this.error = '';

    this.childService.addChild(this.childName, this.birthDate).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving = false)
    ).subscribe({
      next: () => {
        // The dashboard reloads the updated child list.
        void this.router.navigate(['/dashboard']);
      },
      error: (failure: HttpErrorResponse) => {
        if (failure.status === 401) {
          void this.router.navigate(['/login']);
          return;
        }

        this.error = failure.error?.message
          ?? 'Could not add the child. Please try again.';
      }
    });
  }
}
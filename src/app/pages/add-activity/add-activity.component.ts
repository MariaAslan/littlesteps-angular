import { Component, DestroyRef, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ChildService, Child } from '../../child.service';
import { ActivityService } from '../../activity.service';

@Component({
  selector: 'app-add-activity',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './add-activity.component.html',
  styleUrl: './add-activity.component.css',
})
export class AddActivityComponent {
  private readonly childService = inject(ChildService);
  private readonly activityService = inject(ActivityService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  children: Child[] = [];
  loading = true;
  saving = false;
  error = '';

  childID: number | null = null;
  activityName = '';
  activityDate = '';
  activityTime = '';
  notes = '';

  constructor() {
    // Load the authenticated user's children.
    this.childService
      .getChildren()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.children = response.children;
          this.loading = false;
        },
        error: (failure) => {
          this.loading = false;

          if (failure.status === 401) {
            void this.router.navigate(['/login']);
            return;
          }

          this.error = 'Could not load your children. Please try again.';
        },
      });
  }

  onSubmit(form: NgForm): void {
    if (this.loading || this.saving) return;

    this.error = '';

    const name = this.activityName.trim();
    const selectedChild = this.children.find(
      (child) => child.childID === this.childID
    );

    if (
      form.invalid ||
      !name ||
      !selectedChild ||
      !this.isValidDate(this.activityDate) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(this.activityTime)
    ) {
      form.control.markAllAsTouched();
      this.error =
        'Please select a child and enter a valid name, date and time.';
      return;
    }

    this.saving = true;

    this.activityService
      .addActivity({
        childID: selectedChild.childID,
        activityName: name,
        activityDate: this.activityDate,
        activityTime: this.activityTime,
        notes: this.notes.trim(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.saving = false;
        })
      )
      .subscribe({
        next: () => {
          void this.router.navigate(['/dashboard']);
        },
        error: (failure) => {
          if (failure.status === 401) {
            void this.router.navigate(['/login']);
            return;
          }

          this.error =
            failure.error?.error ||
            'Could not save the activity. Please try again.';
        },
      });
  }

  // Validate the calendar date using local time.
  private isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(value + 'T00:00:00');

    return (
      !Number.isNaN(date.getTime()) &&
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  }
}
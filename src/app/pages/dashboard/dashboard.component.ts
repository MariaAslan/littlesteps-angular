import { Component, DestroyRef, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, switchMap } from 'rxjs';
import { AuthService, AuthUser } from '../../auth.service';
import { ChildService, Child } from '../../child.service';
import { ActivityService, Activity } from '../../activity.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {
  private readonly auth = inject(AuthService);
  private readonly childService = inject(ChildService);
  private readonly activityService = inject(ActivityService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  user: AuthUser | null = null;
  children: Child[] = [];
  activities: Activity[] = [];

  loading = true;
  error = '';
  deletingChildID: number | null = null;
  deleteError = '';

  constructor() {
    // Verify the session, then load children and activities.
    this.auth.getCurrentUser().pipe(
      switchMap(response => {
        this.user = response.user;

        return forkJoin({
          childrenResult: this.childService.getChildren(),
          activitiesResult: this.activityService.getActivities()
        });
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: response => {
        this.children = response.childrenResult.children;
        this.activities = response.activitiesResult.activities;
        this.loading = false;
      },
      error: failure => {
        this.loading = false;

        if (failure.status === 401) {
          void this.router.navigate(['/login']);
        } else {
          this.error = 'Could not load your dashboard. Please try again.';
        }
      }
    });
  }

  // Confirm deletion and let PHP verify ownership.
  deleteChild(child: Child): void {
    if (this.deletingChildID !== null) {
      return;
    }

    if (!window.confirm(
      `Delete ${child.childName}? This cannot be undone.`
    )) {
      return;
    }

    this.deletingChildID = child.childID;
    this.deleteError = '';

    this.childService.deleteChild(child.childID)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.children = this.children.filter(
            item => item.childID !== child.childID
          );

          // Remove the deleted child's activities from the display.
          this.activities = this.activities.filter(
            item => item.childID !== child.childID
          );

          this.deletingChildID = null;
        },
        error: failure => {
          this.deletingChildID = null;

          if (failure.status === 401) {
            void this.router.navigate(['/login']);
          } else {
            this.deleteError = failure.error?.message
              ?? 'Could not delete the child. Please try again.';
          }
        }
      });
  }
}
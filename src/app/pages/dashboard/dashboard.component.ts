import { Component, DestroyRef, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, interval, switchMap, tap } from 'rxjs';

import {
  ActivityService,
  Activity,
} from '../../activity.service';

import {
  ChildService,
  Child,
} from '../../child.service';

import { AuthUser } from '../../auth.service';

import {
  ActivityUpdate,
  PlannerReminder,
  PlannerService,
  PlannerSnapshot,
} from '../../planner.service';

import {
  calendarDays,
  torontoMinute,
  validDay,
} from '../../planner-dates';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private readonly planner = inject(PlannerService);
  private readonly childService = inject(ChildService);
  private readonly activityService = inject(ActivityService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private csrfToken = '';

  user: AuthUser | null = null;
  children: Child[] = [];
  activities: Activity[] = [];
  reminders: PlannerReminder[] = [];

  loading = true;
  busy = false;
  error = '';
  success = '';

  tab: 'activities' | 'calendar' | 'reminders' = 'activities';

  search = '';
  childFilter: number | null = null;
  selectedDay = '';
  showCompleted = false;

  nowToronto = torontoMinute();

  month = new Date(
    Number(this.nowToronto.slice(0, 4)),
    Number(this.nowToronto.slice(5, 7)) - 1,
    1,
    12
  );

  weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  edit: ActivityUpdate | null = null;

  reminderActivityID: number | null = null;
  reminderDateTime = '';

  constructor() {
    this.refresh();

    // Update reminder status while the dashboard is open.
    interval(30000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.nowToronto = torontoMinute();
      });
  }

  get locked(): boolean {
    return this.loading || this.busy;
  }

  get today(): string {
    return this.nowToronto.slice(0, 10);
  }

  get weeks(): (string | null)[][] {
    return calendarDays(this.month);
  }

  get todayCount(): number {
    return this.activities.filter(
      (activity) => activity.activityDate === this.today
    ).length;
  }

  get pendingCount(): number {
    return this.reminders.filter(
      (reminder) => !reminder.isCompleted
    ).length;
  }

  get dueCount(): number {
    return this.reminders.filter(
      (reminder) => this.isDue(reminder)
    ).length;
  }

  // Apply the child filter and text search.
  get matchedActivities(): Activity[] {
    const term = this.search.trim().toLocaleLowerCase();

    return this.activities.filter((activity) => {
      const matchesChild =
        this.childFilter === null ||
        activity.childID === this.childFilter;

      const searchableText =
        `${activity.activityName} ${activity.childName} ` +
        `${activity.notes ?? ''}`;

      const matchesSearch =
        !term ||
        searchableText.toLocaleLowerCase().includes(term);

      return matchesChild && matchesSearch;
    });
  }

  get visibleActivities(): Activity[] {
    return this.matchedActivities.filter(
      (activity) =>
        !this.selectedDay ||
        activity.activityDate === this.selectedDay
    );
  }

  get visibleReminders(): PlannerReminder[] {
    return this.reminders.filter((reminder) => {
      const matchesStatus =
        this.showCompleted || !reminder.isCompleted;

      const matchesChild =
        this.childFilter === null ||
        reminder.childID === this.childFilter;

      return matchesStatus && matchesChild;
    });
  }

  eventsOn(day: string): Activity[] {
    return this.matchedActivities.filter(
      (activity) => activity.activityDate === day
    );
  }

  isDue(reminder: PlannerReminder): boolean {
    const reminderTime = reminder.reminderDateTime
      .replace(' ', 'T')
      .slice(0, 16);

    return (
      !reminder.isCompleted &&
      reminderTime <= this.nowToronto
    );
  }

  moveMonth(change: number): void {
    const next = new Date(
      this.month.getFullYear(),
      this.month.getMonth() + change,
      1,
      12
    );

    if (
      next.getFullYear() >= 1000 &&
      next.getFullYear() <= 9999
    ) {
      this.month = next;
    }
  }

  currentMonth(): void {
    this.month = new Date(
      Number(this.today.slice(0, 4)),
      Number(this.today.slice(5, 7)) - 1,
      1,
      12
    );
  }

  chooseDay(day: string): void {
    this.selectedDay = day;
    this.tab = 'activities';
  }

  clearFilters(): void {
    this.childFilter = null;
    this.search = '';
    this.selectedDay = '';
  }

  refresh(): void {
    if (this.busy) return;

    this.loading = true;
    this.error = '';

    this.planner
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (snapshot) => {
          this.apply(snapshot);
          this.loading = false;
        },
        error: (failure) => {
          this.loading = false;
          this.handleError(failure);
        },
      });
  }

  // Replace dashboard data with the authenticated API response.
  private apply(snapshot: PlannerSnapshot): void {
    this.user = snapshot.user;
    this.children = snapshot.children;
    this.activities = snapshot.activities;
    this.reminders = snapshot.reminders;
    this.csrfToken = snapshot.csrfToken;
    this.nowToronto = torontoMinute();

    if (
      this.childFilter !== null &&
      !this.children.some(
        (child) => child.childID === this.childFilter
      )
    ) {
      this.childFilter = null;
    }

    if (
      this.reminderActivityID !== null &&
      !this.activities.some(
        (activity) =>
          activity.activityID === this.reminderActivityID
      )
    ) {
      this.reminderActivityID = null;
    }
  }

  // Copy values so cancelling does not change the displayed activity.
  startEdit(activity: Activity): void {
    if (this.locked) return;

    this.error = '';
    this.success = '';

    this.edit = {
      activityID: activity.activityID,
      childID: activity.childID,
      activityName: activity.activityName,
      activityDate: activity.activityDate,
      activityTime: (activity.activityTime ?? '').slice(0, 5),
      notes: activity.notes ?? '',
    };
  }

  saveEdit(form: NgForm): void {
    if (this.locked || !this.edit) return;

    const value = this.edit;

    if (
      form.invalid ||
      !value.activityName.trim() ||
      !validDay(value.activityDate) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.activityTime) ||
      !this.children.some(
        (child) => child.childID === value.childID
      )
    ) {
      form.control.markAllAsTouched();
      this.error =
        'Please enter a name, child, valid date and time.';
      return;
    }

    const payload: ActivityUpdate = {
      ...value,
      activityName: value.activityName.trim(),
      notes: value.notes.trim(),
    };

    this.mutate(
      this.planner.updateActivity(payload, this.csrfToken),
      'Activity updated. Existing reminders keep their scheduled times.',
      () => {
        this.edit = null;
      }
    );
  }

  deleteActivity(activity: Activity): void {
    if (this.locked) return;

    const confirmed = window.confirm(
      `Delete "${activity.activityName}" and its reminders? ` +
      'This cannot be undone.'
    );

    if (!confirmed) return;

    this.mutate(
      this.activityService.deleteActivity(activity.activityID),
      'Activity deleted.',
      () => {
        if (this.edit?.activityID === activity.activityID) {
          this.edit = null;
        }
      }
    );
  }

  deleteChild(child: Child): void {
    if (this.locked) return;

    const confirmed = window.confirm(
      `Delete ${child.childName}, their activities and reminders? ` +
      'This cannot be undone.'
    );

    if (!confirmed) return;

    this.mutate(
      this.childService.deleteChild(child.childID),
      'Child deleted.',
      () => {
        this.edit = null;
      }
    );
  }

  prepareReminder(activity: Activity): void {
    this.reminderActivityID = activity.activityID;
    this.reminderDateTime = '';
    this.tab = 'reminders';
    this.error = '';
    this.success = '';
  }

  addReminder(form: NgForm): void {
    if (this.locked) return;

    if (
      form.invalid ||
      this.reminderActivityID === null ||
      !this.activities.some(
        (activity) =>
          activity.activityID === this.reminderActivityID
      ) ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(
        this.reminderDateTime
      ) ||
      this.reminderDateTime <= torontoMinute()
    ) {
      form.control.markAllAsTouched();
      this.error =
        'Choose an activity and a future Toronto date and time.';
      return;
    }

    this.mutate(
      this.planner.addReminder(
        this.reminderActivityID,
        this.reminderDateTime,
        this.csrfToken
      ),
      'Reminder added.',
      () => {
        this.reminderActivityID = null;
        this.reminderDateTime = '';
      }
    );
  }

  completeReminder(reminder: PlannerReminder): void {
    if (this.locked || reminder.isCompleted) return;

    this.mutate(
      this.planner.completeReminder(
        reminder.reminderID,
        this.csrfToken
      ),
      'Reminder completed.'
    );
  }

  // Refresh data after confirmed writes and prevent overlapping requests.
  private mutate(
    request: Observable<unknown>,
    message: string,
    afterSave: () => void = () => {}
  ): void {
    if (this.locked) return;

    this.busy = true;
    this.error = '';
    this.success = '';

    let saved = false;

    request
      .pipe(
        tap(() => {
          saved = true;
          this.success = message;
          afterSave();
        }),
        switchMap(() => this.planner.load()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (snapshot) => {
          this.apply(snapshot);
          this.busy = false;
        },
        error: (failure) => {
          this.busy = false;

          if (saved) {
            this.error =
              'Saved, but the dashboard could not refresh. ' +
              'Use Refresh before making another change.';
          } else {
            this.handleError(failure);
          }
        },
      });
  }

  private handleError(failure: unknown): void {
    const result = failure as {
      status?: number;
      error?: {
        error?: string;
        message?: string;
      };
    };

    if (result.status === 401) {
      void this.router.navigate(['/login']);
      return;
    }

    this.error =
      result.error?.error ??
      result.error?.message ??
      'Could not load or save data. Please try Refresh.';
  }
}
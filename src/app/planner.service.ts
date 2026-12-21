import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import type {
  Activity,
  AddActivityPayload,
} from './activity.service';
import type { Child } from './child.service';
import type { AuthUser } from './auth.service';

export interface PlannerReminder {
  reminderID: number;
  activityID: number;
  childID: number;
  activityName: string;
  childName: string;
  reminderDateTime: string;
  isCompleted: number;
}

export interface PlannerSnapshot {
  user: AuthUser;
  children: Child[];
  activities: Activity[];
  reminders: PlannerReminder[];
  csrfToken: string;
}

export interface ActivityUpdate extends AddActivityPayload {
  activityID: number;
}

@Injectable({
  providedIn: 'root',
})
export class PlannerService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/LittleSteps/api/planner.php';

  // Load the authenticated user's planner data.
  load(): Observable<PlannerSnapshot> {
    return this.http.get<PlannerSnapshot>(this.apiUrl, {
      withCredentials: true,
    });
  }

  // Save changes to an existing activity.
  updateActivity(
    payload: ActivityUpdate,
    csrfToken: string
  ): Observable<{ message: string }> {
    return this.send({
      ...payload,
      action: 'updateActivity',
      csrfToken,
    });
  }

  // Create a reminder using Toronto local time.
  addReminder(
    activityID: number,
    reminderDateTime: string,
    csrfToken: string
  ): Observable<{ message: string }> {
    return this.send({
      activityID,
      reminderDateTime,
      action: 'addReminder',
      csrfToken,
    });
  }

  // Mark an existing reminder as completed.
  completeReminder(
    reminderID: number,
    csrfToken: string
  ): Observable<{ message: string }> {
    return this.send({
      reminderID,
      action: 'completeReminder',
      csrfToken,
    });
  }

  // Include the PHP session cookie with each request.
  private send(
    payload: object
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      this.apiUrl,
      payload,
      { withCredentials: true }
    );
  }
}
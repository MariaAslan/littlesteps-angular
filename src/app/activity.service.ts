import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Activity {
  activityID: number;
  childID: number;
  activityName: string;
  activityDate: string;
  activityTime: string | null;
  notes: string | null;
  childName: string;
}

export interface ActivitiesResponse {
  activities: Activity[];
}

export interface AddActivityPayload {
  childID: number;
  activityName: string;
  activityDate: string;
  activityTime: string;
  notes: string;
}

export interface AddActivityResponse {
  message: string;
  activity: Activity;
}

@Injectable({
  providedIn: 'root',
})
export class ActivityService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/LittleSteps/api';

  // Load activities belonging to the authenticated user's children.
  getActivities(): Observable<ActivitiesResponse> {
    return this.http.get<ActivitiesResponse>(
      `${this.apiUrl}/activities.php`,
      { withCredentials: true }
    );
  }

  // Save an activity using the authenticated PHP session.
  addActivity(
    payload: AddActivityPayload
  ): Observable<AddActivityResponse> {
    return this.http.post<AddActivityResponse>(
      `${this.apiUrl}/add_activity.php`,
      payload,
      { withCredentials: true }
    );
  }
}
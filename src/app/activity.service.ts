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

  getActivities(): Observable<ActivitiesResponse> {
    return this.http.get<ActivitiesResponse>(
      `${this.apiUrl}/activities.php`,
      { withCredentials: true }
    );
  }

  addActivity(
    payload: AddActivityPayload
  ): Observable<AddActivityResponse> {
    return this.http.post<AddActivityResponse>(
      `${this.apiUrl}/add_activity.php`,
      payload,
      { withCredentials: true }
    );
  }

  // PHP verifies ownership before deleting the activity.
  deleteActivity(activityID: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.apiUrl}/delete_activity.php`,
      { activityID },
      { withCredentials: true }
    );
  }
}
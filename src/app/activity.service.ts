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

@Injectable({
  providedIn: 'root'
})
export class ActivityService {
  private readonly http = inject(HttpClient);

  // Load activities belonging to the authenticated user's children.
  getActivities(): Observable<ActivitiesResponse> {
    return this.http.get<ActivitiesResponse>(
      '/LittleSteps/api/activities.php',
      { withCredentials: true }
    );
  }
}
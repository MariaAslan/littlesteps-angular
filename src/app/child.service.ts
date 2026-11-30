import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Child {
  childID: number;
  childName: string;
  birthDate: string | null;
}

export interface ChildrenResponse {
  children: Child[];
}

export interface AddChildResponse {
  message: string;
  child: Child;
}

@Injectable({
  providedIn: 'root'
})
export class ChildService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/LittleSteps/api';

  // Load the authenticated user's children.
  getChildren(): Observable<ChildrenResponse> {
    return this.http.get<ChildrenResponse>(
      `${this.apiUrl}/children.php`,
      { withCredentials: true }
    );
  }

  // PHP assigns the new child to the logged-in user.
  addChild(
    childName: string,
    birthDate: string
  ): Observable<AddChildResponse> {
    const data = new FormData();
    data.append('childName', childName.trim());
    data.append('birthDate', birthDate);

    return this.http.post<AddChildResponse>(
      `${this.apiUrl}/add_child.php`,
      data,
      { withCredentials: true }
    );
  }
    // Delete a child; PHP verifies ownership using the session.
  deleteChild(childID: number): Observable<{ message: string }> {
    const data = new FormData();
    data.append('childID', String(childID));

    return this.http.post<{ message: string }>(
      `${this.apiUrl}/delete_child.php`,
      data,
      { withCredentials: true }
    );
  }
}
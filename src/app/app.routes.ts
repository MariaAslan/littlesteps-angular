import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AddChildComponent } from './pages/add-child/add-child.component';
import { AddActivityComponent } from './pages/add-activity/add-activity.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  
  { path: 'dashboard', component: DashboardComponent },
  { path: 'add-child', component: AddChildComponent },
  { path: 'add-activity', component: AddActivityComponent },
  { path: '**', redirectTo: '' },
];
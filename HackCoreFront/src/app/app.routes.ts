import { Routes } from '@angular/router';
import { LandingPageComponent } from './components/landing-page/landing-page.component';
import { SignupComponent } from './components/auth/signup/signup.component';
import { LoginComponent } from './components/auth/login/login.component';
import { ProfileComponent } from './components/profile/profile.component';
import { WorkspaceLayoutComponent } from './components/workspace/workspace-layout/workspace-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: LandingPageComponent
  },
  {
    path: 'signup',
    component: SignupComponent
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'profile',
    component: ProfileComponent
  },
  {
    path: 'workspace/:id',
    component: WorkspaceLayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./components/workspace/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'settings-crew',
        loadComponent: () => import('./components/workspace/settings-crew/settings-crew.component').then(m => m.SettingsCrewComponent)
      },{
        path: 'people-teams',
        loadComponent: () => import('./components/workspace/people-teams/people-teams.component').then(m => m.PeopleTeamsComponent)
      },{
        path: 'tracks-schedule',
        loadComponent: () => import('./components/workspace/tracks-schedule/tracks-schedule.component').then(m => m.TracksScheduleComponent)
      },{
        path: 'judging',
        loadComponent: () => import('./components/workspace/judging/judging.component').then(m => m.JudgingComponent)
      },{
        path: 'help-desk',
        loadComponent: () => import('./components/workspace/help-desk/help-desk.component').then(m => m.HelpDeskComponent)
      },{
        path: 'my-profile',
        loadComponent: () => import('./components/workspace/my-profile/my-profile.component').then(m => m.MyProfileComponent)
      },{
        path: 'info-help',
        loadComponent: () => import('./components/workspace/info-help/info-help.component').then(m => m.InfoHelpComponent)
      },{
        path: 'workspace-board',
        loadComponent: () => import('./components/workspace/workspace-board/workspace-board.component').then(m => m.WorkspaceBoardComponent)
      },{
        path: 'team-hub',
        loadComponent: () => import('./components/workspace/team-hub/team-hub.component').then(m => m.TeamHubComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];

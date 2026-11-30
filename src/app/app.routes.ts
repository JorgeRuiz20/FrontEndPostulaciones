import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login.component';
import { TokenRedirectComponent } from './features/auth/token-redirect.component';
import { DashboardPostulanteComponent } from './features/postulante/dashboard-postulante.component';
import { EvaluacionRunnerComponent } from './features/postulante/evaluacion-runner.component';
import { ProcesoCompletadoComponent } from './features/postulante/proceso-completado.component';
import { DashboardRRHHComponent } from './features/rrhh/dashboard-rrhh.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'acceso/:token', component: TokenRedirectComponent },
  { path: 'postulante', component: DashboardPostulanteComponent },
  { path: 'evaluacion/:id', component: EvaluacionRunnerComponent },
  { path: 'proceso-completado', component: ProcesoCompletadoComponent },
  { path: 'rrhh', component: DashboardRRHHComponent },
  { path: '**', redirectTo: 'login' }
];

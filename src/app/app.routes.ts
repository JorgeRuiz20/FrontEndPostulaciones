import { Routes } from '@angular/router';
import { sessionGuard } from './core/guards/session.guard';
import { LoginComponent } from './features/auth/login.component';
import { TokenRedirectComponent } from './features/auth/token-redirect.component';
import { DashboardPostulanteComponent } from './features/postulante/dashboard-postulante.component';
import { EvaluacionRunnerComponent } from './features/postulante/evaluacion-runner.component';
import { ProcesoCompletadoComponent } from './features/postulante/proceso-completado.component';
import { DashboardRRHHComponent } from './features/rrhh/dashboard-rrhh.component';
import { AdminPanelComponent } from './features/admin/admin-panel.component';
import { LandingComponent } from './features/public/landing.component';
import { PostulacionPublicaComponent } from './features/public/postulacion-publica.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'postular', component: PostulacionPublicaComponent },
  { path: 'login', component: LoginComponent },
  { path: 'acceso/:token', component: TokenRedirectComponent },
  { path: 'postulante', component: DashboardPostulanteComponent, canActivate: [sessionGuard], data: { roles: ['Postulante'] } },
  { path: 'evaluacion/:id', component: EvaluacionRunnerComponent, canActivate: [sessionGuard], data: { roles: ['Postulante'] } },
  { path: 'proceso-completado', component: ProcesoCompletadoComponent, canActivate: [sessionGuard], data: { roles: ['Postulante'] } },
  { path: 'rrhh', component: DashboardRRHHComponent, canActivate: [sessionGuard], data: { roles: ['RecursosHumanos', 'Administrador', 'SuperAdmin'] } },
  { path: 'admin', component: AdminPanelComponent, canActivate: [sessionGuard], data: { roles: ['Administrador', 'SuperAdmin'] } },
  { path: '**', redirectTo: '' }
];

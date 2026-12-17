// Temporary landing page so login/logout can be shown. Replaced by the real dashboard (L5, day 3).
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
  selector: 'app-dashboard',
  template: `
    <h1>Tableau de bord</h1>
    <p>Connecté en tant que {{ authService.user()?.email }}</p>
    <button type="button" (click)="logout()">Se déconnecter</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected async logout(): Promise<void> {
    await this.authService.logout();
    await this.router.navigateByUrl('/login');
  }
}
// core/layout/navbar.ts
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { toFrenchAuthMessage } from '../auth/auth-errors';

interface NavLink {
  readonly label: string;
  readonly path: string;
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="navbar" aria-label="Navigation principale">
      <a class="brand" routerLink="/dashboard">Suivi des dépenses</a>

      <ul class="links">
        @for (link of links; track link.path) {
          <li>
            <a [routerLink]="link.path" routerLinkActive="active">{{ link.label }}</a>
          </li>
        }
      </ul>

      <div class="account">
        @if (user(); as currentUser) {
          <span class="user-name">{{ currentUser.displayName ?? currentUser.email }}</span>
        }
        <button type="button" class="logout" (click)="logout()">Se déconnecter</button>
      </div>
    </nav>

    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
  `,
  styles: `
    .navbar {
      display: flex;
      align-items: center;
      gap: 24px;
      padding: 12px 24px;
      background: #1e3a8a;
      color: #fff;
    }
    .brand {
      font-weight: 700;
      font-size: 1.1rem;
      color: #fff;
      text-decoration: none;
    }
    .links {
      display: flex;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
      flex: 1;
    }
    .links a {
      display: block;
      padding: 6px 12px;
      border-radius: 6px;
      color: #dbe4ff;
      text-decoration: none;
    }
    .links a:hover { background: rgba(255, 255, 255, 0.12); }
    .links a.active { background: rgba(255, 255, 255, 0.22); color: #fff; }
    .account { display: flex; align-items: center; gap: 12px; }
    .user-name { font-size: 0.9rem; opacity: 0.9; }
    .logout {
      padding: 6px 14px;
      border: 1px solid rgba(255, 255, 255, 0.6);
      border-radius: 6px;
      background: transparent;
      color: #fff;
      cursor: pointer;
    }
    .logout:hover { background: rgba(255, 255, 255, 0.15); }
    .error {
      margin: 0;
      padding: 8px 24px;
      background: #fee2e2;
      color: #991b1b;
    }
    @media (max-width: 720px) {
      .navbar { flex-wrap: wrap; gap: 12px; }
      .links { order: 3; flex-basis: 100%; flex-wrap: wrap; }
    }
  `,
})
export class Navbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly user = this.auth.user;
  protected readonly error = signal<string | null>(null);

  protected readonly links: readonly NavLink[] = [
    { label: 'Tableau de bord', path: '/dashboard' },
    { label: 'Dépenses', path: '/transactions' },
    { label: 'Budgets', path: '/budgets' },
    { label: 'Rapports', path: '/reports' },
  ];

  protected async logout(): Promise<void> {
    this.error.set(null);
    try {
      await this.auth.logout();
      await this.router.navigate(['/login']);
    } catch (e) {
      this.error.set(toFrenchAuthMessage(e));
    }
  }
}

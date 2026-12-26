// core/layout/navbar.ts
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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
    <header class="navbar">
      <div class="inner">
        <a class="brand" routerLink="/dashboard">
          <span class="logo" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path
                d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"
              />
              <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
            </svg>
          </span>
          <span class="brand-name">Suivi des dépenses</span>
        </a>

        <nav aria-label="Navigation principale">
          <ul class="links">
            @for (link of links; track link.path) {
              <li>
                <a [routerLink]="link.path" routerLinkActive="active" ariaCurrentWhenActive="page">{{
                  link.label
                }}</a>
              </li>
            }
          </ul>
        </nav>

        <div class="account">
          @if (user()) {
            <span class="avatar" aria-hidden="true">{{ initial() }}</span>
            <span class="user-name">{{ displayName() }}</span>
          }
          <button type="button" class="logout" (click)="logout()">Se déconnecter</button>
        </div>
      </div>
    </header>

    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
  `,
  styles: `
    .navbar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: linear-gradient(135deg, #1e3a8a, #2563eb);
      color: #fff;
      box-shadow: 0 2px 8px rgba(30, 58, 138, 0.25);
    }
    .inner {
      display: flex;
      align-items: center;
      gap: 24px;
      max-width: 1000px;
      margin: 0 auto;
      padding: 10px 20px;
    }
    nav { flex: 1; }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      color: #fff;
      font-weight: 700;
      font-size: 1.05rem;
      text-decoration: none;
    }
    .logo {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.18);
    }

    .links {
      display: flex;
      gap: 4px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .links a {
      display: block;
      padding: 7px 14px;
      border-radius: 999px;
      color: #dbe4ff;
      font-size: 0.92rem;
      text-decoration: none;
      white-space: nowrap;
      transition: background 0.15s, color 0.15s;
    }
    .links a:hover { background: rgba(255, 255, 255, 0.14); color: #fff; }
    .links a.active { background: #fff; color: #1e3a8a; font-weight: 600; }

    .account { display: flex; align-items: center; gap: 10px; }
    .avatar {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #fff;
      color: #1e3a8a;
      font-weight: 700;
      font-size: 0.9rem;
    }
    .user-name {
      max-width: 160px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 0.9rem;
    }
    .logout {
      padding: 7px 14px;
      border: 1px solid rgba(255, 255, 255, 0.55);
      border-radius: 8px;
      background: transparent;
      color: #fff;
      font-size: 0.88rem;
      cursor: pointer;
      transition: background 0.15s;
    }
    .logout:hover { background: rgba(255, 255, 255, 0.16); }

    a:focus-visible,
    button:focus-visible {
      outline: 2px solid #fff;
      outline-offset: 2px;
    }

    .error {
      margin: 0;
      padding: 8px 20px;
      background: #fee2e2;
      color: #991b1b;
      text-align: center;
    }

    @media (max-width: 720px) {
      .inner { flex-wrap: wrap; gap: 10px 12px; }
      .brand { flex: 1; }
      nav { order: 3; flex-basis: 100%; overflow-x: auto; }
      .user-name { display: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      .links a, .logout { transition: none; }
    }
  `,
})
export class Navbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly user = this.auth.user;
  protected readonly error = signal<string | null>(null);

  protected readonly displayName = computed(
    () => this.user()?.displayName || this.user()?.email || '',
  );
  protected readonly initial = computed(() => this.displayName().charAt(0).toUpperCase());

  protected readonly links: readonly NavLink[] = [
    { label: 'Tableau de bord', path: '/dashboard' },
    { label: 'Dépenses', path: '/transactions' },
    { label: 'Catégories', path: '/categories' },

    { label: 'Budgets', path: '/budgets' },
    { label: 'Prévues', path: '/planned' },
    { label: 'Importer', path: '/import' },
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
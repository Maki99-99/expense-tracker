// core/layout/shell.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CategoryService } from '../../features/categories/services/category.service';
import { Navbar } from './navbar';

@Component({
  selector: 'app-shell',
  imports: [Navbar, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-navbar />
    <main class="content">
      <router-outlet />
    </main>
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      background: #f5f7fb;
    }
    .content {
      max-width: 1000px;
      margin: 0 auto;
      padding: 24px 20px;
    }
  `,
})
export class Shell {
  constructor() {
    // The user is signed in and verified here. Create the default categories (done once).
    // Not critical: a failure must not block the page, the next visit tries again.
    inject(CategoryService)
      .ensureDefaults()
      .catch(() => undefined);
  }
}
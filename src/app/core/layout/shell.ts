// core/layout/shell.ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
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
    :host { display: block; min-height: 100vh; background: #f5f7fb; }
    .content { max-width: 1000px; margin: 0 auto; padding: 24px 20px; }
  `,
})
export class Shell {}

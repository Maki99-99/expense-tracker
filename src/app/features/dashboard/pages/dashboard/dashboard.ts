// Temporary page so the login flow has somewhere to land. Replaced by the real dashboard (L5, day 3).
import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  template: `
    <h1>Tableau de bord</h1>
    <p>Bienvenue !</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {}
import { Routes } from '@angular/router';
import { authGuard, guestGuard, verifyEmailGuard } from './core/auth/auth.guards';
import { Shell } from './core/layout/shell';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/register/register').then((m) => m.Register),
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/forgot-password/forgot-password').then(
        (m) => m.ForgotPassword,
      ),
  },
  {
    path: 'verify-email',
    canActivate: [verifyEmailGuard],
    loadComponent: () =>
      import('./features/auth/pages/verify-email/verify-email').then((m) => m.VerifyEmail),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/transactions/pages/transactions/transactions').then(
            (m) => m.Transactions,
          ),
      },

            {
        path: 'categories',
        loadComponent: () =>
          import('./features/categories/pages/categories/categories').then((m) => m.Categories),
      },
      {
        path: 'budgets',
        loadComponent: () =>
          import('./features/budgets/pages/budgets/budgets').then((m) => m.Budgets),
      },


      {
        path: 'import',
        loadComponent: () => import('./features/import/import-page').then((m) => m.ImportPage),
      },


            {
        path: 'planned',
        loadComponent: () =>
          import('./features/planned/pages/planned-expenses/planned-expenses').then(
            (m) => m.PlannedExpenses,
          ),
          
      },
            {
        path: 'reports',
        loadComponent: () =>
          import('./features/reports/pages/reports/reports').then((m) => m.Reports),
      },
    ],
  },
];
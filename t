[1mdiff --git a/src/app/app.routes.ts b/src/app/app.routes.ts[m
[1mindex 703c9ff..53eaf22 100644[m
[1m--- a/src/app/app.routes.ts[m
[1m+++ b/src/app/app.routes.ts[m
[36m@@ -1,5 +1,6 @@[m
 import { Routes } from '@angular/router';[m
 import { authGuard, guestGuard } from './core/auth/auth.guards';[m
[32m+[m[32mimport { Shell } from './core/layout/shell';[m
 [m
 export const routes: Routes = [[m
   {[m
[36m@@ -14,9 +15,15 @@[m [mexport const routes: Routes = [[m
   },[m
   {[m
     path: '',[m
[31m-    pathMatch: 'full',[m
[32m+[m[32m    component: Shell,[m
     canActivate: [authGuard],[m
[31m-    loadComponent: () =>[m
[31m-      import('./features/dashboard/pages/dashboard/dashboard').then((m) => m.Dashboard),[m
[32m+[m[32m    children: [[m
[32m+[m[32m      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },[m
[32m+[m[32m      {[m
[32m+[m[32m        path: 'dashboard',[m
[32m+[m[32m        loadComponent: () =>[m
[32m+[m[32m          import('./features/dashboard/pages/dashboard/dashboard').then((m) => m.Dashboard),[m
[32m+[m[32m      },[m
[32m+[m[32m    ],[m
   },[m
 ];[m
\ No newline at end of file[m

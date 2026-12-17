// core/auth/auth.service.ts
// TEMPORARY STUB so L2 compiles before Maki's real AuthService (M2) is merged.
// DO NOT COMMIT THIS FILE: keep Maki's version when you merge.
import { Injectable, signal } from '@angular/core';

export interface AppUser {
  readonly displayName: string | null;
  readonly email: string | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _user = signal<AppUser | null>(null);
  readonly user = this._user.asReadonly();

  async logout(): Promise<void> {
    this._user.set(null);
  }
}

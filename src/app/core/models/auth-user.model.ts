// core/models/auth-user.model.ts
// The signed-in user, as the rest of the app sees it (no Firebase type leaks out of AuthService).
export interface AuthUser {
  readonly uid: string;
  readonly displayName: string | null;
  readonly email: string | null;
  readonly emailVerified: boolean;
}
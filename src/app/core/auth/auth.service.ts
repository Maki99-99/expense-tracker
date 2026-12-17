// core/auth/auth.service.ts
// The only place (with core/firebase) that talks to Firebase Authentication.
import { computed, inject, Injectable, signal } from '@angular/core';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { FIREBASE_AUTH } from '../firebase/firebase';
import { AuthUser } from '../models/auth-user.model';

function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    emailVerified: user.emailVerified,
  };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = inject(FIREBASE_AUTH);

  private readonly _user = signal<AuthUser | null>(null);
  readonly user = this._user.asReadonly();
  readonly isEmailVerified = computed(() => this._user()?.emailVerified === true);

  /** Resolves once Firebase has restored the session. Guards wait for it on page refresh. */
  readonly ready = new Promise<void>((resolve) => {
    onAuthStateChanged(this.auth, (user) => {
      this.setUser(user);
      resolve();
    });
  });

  async register(email: string, password: string): Promise<void> {
    const { user } = await createUserWithEmailAndPassword(this.auth, email, password);
    this.setUser(user);
    await sendEmailVerification(user);
  }

  async login(email: string, password: string): Promise<void> {
    const { user } = await signInWithEmailAndPassword(this.auth, email, password);
    this.setUser(user);
  }

  async logout(): Promise<void> {
    await signOut(this.auth);
    this.setUser(null);
  }

  async sendVerificationEmail(): Promise<void> {
    if (this.auth.currentUser) {
      await sendEmailVerification(this.auth.currentUser);
    }
  }

  /** Firebase does not refresh `emailVerified` by itself: call this after the user clicked the link. */
  async reloadUser(): Promise<void> {
    if (this.auth.currentUser) {
      await this.auth.currentUser.reload();
      this.setUser(this.auth.currentUser);
    }
  }

  async resetPassword(email: string): Promise<void> {
    await sendPasswordResetEmail(this.auth, email);
  }

  private setUser(user: User | null): void {
    this._user.set(user ? toAuthUser(user) : null);
  }
}
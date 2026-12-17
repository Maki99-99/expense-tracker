import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { AuthUser } from '../models/auth-user.model';
import { authGuard, guestGuard, verifyEmailGuard } from './auth.guards';
import { AuthService } from './auth.service';

const verifiedUser: AuthUser = {
  uid: '1',
  displayName: null,
  email: 'a@b.c',
  emailVerified: true,
};
const unverifiedUser: AuthUser = { ...verifiedUser, emailVerified: false };

describe('auth guards', () => {
  const user = signal<AuthUser | null>(null);
  let router: Router;

  async function run(guard: typeof authGuard): Promise<boolean | string> {
    const result = await TestBed.runInInjectionContext(() => guard({} as never, {} as never));
    return result instanceof UrlTree ? router.serializeUrl(result) : (result as boolean);
  }

  beforeEach(() => {
    user.set(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            ready: Promise.resolve(),
            user,
            isEmailVerified: () => user()?.emailVerified === true,
          },
        },
      ],
    });
    router = TestBed.inject(Router);
  });

  describe('authGuard', () => {
    it('redirects a visitor to /login', async () => {
      expect(await run(authGuard)).toBe('/login');
    });

    it('redirects an unverified user to /verify-email', async () => {
      user.set(unverifiedUser);
      expect(await run(authGuard)).toBe('/verify-email');
    });

    it('lets a verified user in', async () => {
      user.set(verifiedUser);
      expect(await run(authGuard)).toBe(true);
    });
  });

  describe('guestGuard', () => {
    it('lets a visitor in', async () => {
      expect(await run(guestGuard)).toBe(true);
    });

    it('redirects a signed-in user to /', async () => {
      user.set(verifiedUser);
      expect(await run(guestGuard)).toBe('/');
    });
  });

  describe('verifyEmailGuard', () => {
    it('redirects a visitor to /login', async () => {
      expect(await run(verifyEmailGuard)).toBe('/login');
    });

    it('lets an unverified user in', async () => {
      user.set(unverifiedUser);
      expect(await run(verifyEmailGuard)).toBe(true);
    });

    it('redirects a verified user to /', async () => {
      user.set(verifiedUser);
      expect(await run(verifyEmailGuard)).toBe('/');
    });
  });
});
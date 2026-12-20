import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { VerifyEmail } from './verify-email';

describe('VerifyEmail', () => {
  function setup(options: { verified?: boolean; sendError?: unknown } = {}) {
    const authService = {
      user: signal({ uid: '1', displayName: null, email: 'a@b.com', emailVerified: false }),
      isEmailVerified: vi.fn(() => options.verified === true),
      sendVerificationEmail: vi.fn(() =>
        options.sendError ? Promise.reject(options.sendError) : Promise.resolve(),
      ),
      reloadUser: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      imports: [VerifyEmail],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }],
    });
    const fixture = TestBed.createComponent(VerifyEmail);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    return { fixture, element, authService, navigate };
  }

  async function click(
    fixture: ReturnType<typeof setup>['fixture'],
    element: HTMLElement,
    selector: string,
  ): Promise<void> {
    element.querySelector<HTMLButtonElement>(selector)!.click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it("shows the user's email", () => {
    const { element } = setup();
    expect(element.querySelector('strong')?.textContent).toBe('a@b.com');
  });

  it('sends the verification email again and confirms it', async () => {
    const { fixture, element, authService } = setup();
    await click(fixture, element, '#resend');

    expect(authService.sendVerificationEmail).toHaveBeenCalledOnce();
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Email envoyé');
  });

  it('shows a French message when sending fails', async () => {
    const error = Object.assign(new Error('firebase'), { code: 'auth/too-many-requests' });
    const { fixture, element } = setup({ sendError: error });
    await click(fixture, element, '#resend');

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Trop de tentatives');
  });

  it('goes to the home page once the email is verified', async () => {
    const { fixture, element, authService, navigate } = setup({ verified: true });
    await click(fixture, element, '#check');

    expect(authService.reloadUser).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('stays on the page when the email is not verified yet', async () => {
    const { fixture, element, navigate } = setup({ verified: false });
    await click(fixture, element, '#check');

    expect(navigate).not.toHaveBeenCalled();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('pas encore vérifié');
  });

  it('logs out and goes to the login page', async () => {
    const { fixture, element, authService, navigate } = setup();
    await click(fixture, element, '#logout');

    expect(authService.logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/login');
  });
});
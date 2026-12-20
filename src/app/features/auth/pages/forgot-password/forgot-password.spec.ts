import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
  const authService = { resetPassword: vi.fn() };

  function setup(service: Pick<AuthService, 'resetPassword'> = authService) {
    TestBed.configureTestingModule({
      imports: [ForgotPassword],
      providers: [provideRouter([]), { provide: AuthService, useValue: service }],
    });
    const fixture = TestBed.createComponent(ForgotPassword);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function fillEmail(element: HTMLElement, value: string): void {
    const input = element.querySelector<HTMLInputElement>('#email')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(
    fixture: ReturnType<typeof setup>['fixture'],
    element: HTMLElement,
  ): Promise<void> {
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(() => authService.resetPassword.mockReset());

  it('does not call the service when the email is invalid', async () => {
    const { fixture, element } = setup();
    fillEmail(element, 'not-an-email');
    await submit(fixture, element);

    expect(authService.resetPassword).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Veuillez saisir une adresse email valide.');
  });

  it('sends the reset email and shows a neutral confirmation', async () => {
    authService.resetPassword.mockResolvedValue(undefined);
    const { fixture, element } = setup();
    fillEmail(element, 'a@b.com');
    await submit(fixture, element);

    expect(authService.resetPassword).toHaveBeenCalledWith('a@b.com');
    expect(element.querySelector('[role="status"]')?.textContent).toContain(
      'Si un compte existe',
    );
  });

  it('shows a French message when Firebase refuses', async () => {
    const error = Object.assign(new Error('firebase'), { code: 'auth/network-request-failed' });
    const { fixture, element } = setup({ resetPassword: () => Promise.reject(error) });
    fillEmail(element, 'a@b.com');
    await submit(fixture, element);

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('réseau');
  });
});
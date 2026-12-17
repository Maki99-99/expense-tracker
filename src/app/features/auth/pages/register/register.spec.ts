import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { Register } from './register';

describe('Register', () => {
  const authService = { register: vi.fn() };

  function setup(service: Pick<AuthService, 'register'> = authService) {
    TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), { provide: AuthService, useValue: service }],
    });
    const fixture = TestBed.createComponent(Register);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element, router: TestBed.inject(Router) };
  }

  function fill(element: HTMLElement, email: string, password: string, confirm: string): void {
    const set = (selector: string, value: string) => {
      const input = element.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    set('#email', email);
    set('#password', password);
    set('#confirmPassword', confirm);
  }

  beforeEach(() => authService.register.mockReset());

  it('refuses two different passwords', async () => {
    const { fixture, element } = setup();

    fill(element, 'a@b.com', 'secret1', 'secret2');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(authService.register).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Les mots de passe ne correspondent pas.');
  });

  it('refuses a password shorter than 6 characters', async () => {
    const { fixture, element } = setup();

    fill(element, 'a@b.com', '12345', '12345');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(authService.register).not.toHaveBeenCalled();
    expect(element.textContent).toContain('au moins 6 caractères');
  });

  it('creates the account and goes to /verify-email', async () => {
    authService.register.mockResolvedValue(undefined);
    const { fixture, element, router } = setup();
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fill(element, 'a@b.com', 'secret1', 'secret1');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(authService.register).toHaveBeenCalledWith('a@b.com', 'secret1');
    expect(navigate).toHaveBeenCalledWith('/verify-email');
  });

  it('shows a French message when the email is already used', async () => {
    const error = Object.assign(new Error('firebase'), { code: 'auth/email-already-in-use' });
    const { fixture, element } = setup({ register: () => Promise.reject(error) });

    fill(element, 'a@b.com', 'secret1', 'secret1');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Un compte existe déjà avec cette adresse email.',
    );
  });
});
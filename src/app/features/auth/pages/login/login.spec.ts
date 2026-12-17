import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { Login } from './login';

describe('Login', () => {
  const authService = { login: vi.fn() };

  function setup(service: Pick<AuthService, 'login'> = authService) {
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), { provide: AuthService, useValue: service }],
    });
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element, router: TestBed.inject(Router) };
  }

  function fill(element: HTMLElement, email: string, password: string): void {
    const set = (selector: string, value: string) => {
      const input = element.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    set('#email', email);
    set('#password', password);
  }

  beforeEach(() => authService.login.mockReset());

  it('does not call the service when the form is invalid', async () => {
    const { fixture, element } = setup();
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(authService.login).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Veuillez saisir une adresse email valide.');
  });

  it('logs in and goes to the home page', async () => {
    authService.login.mockResolvedValue(undefined);
    const { fixture, element, router } = setup();
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fill(element, 'a@b.com', 'secret1');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(authService.login).toHaveBeenCalledWith('a@b.com', 'secret1');
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('shows a French message when Firebase refuses', async () => {
    const error = Object.assign(new Error('firebase'), { code: 'auth/invalid-credential' });
    const { fixture, element } = setup({ login: () => Promise.reject(error) });

    fill(element, 'a@b.com', 'wrong-password');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Email ou mot de passe incorrect.',
    );
  });
});
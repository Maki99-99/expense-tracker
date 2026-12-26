// core/layout/navbar.spec.ts
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { Navbar } from './navbar';

describe('Navbar', () => {
  function setup() {
    let logoutCalls = 0;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        {
          provide: AuthService,
          useValue: {
            user: signal({ displayName: 'Lotfi', email: 'lotfi@test.tn' }),
            logout: async () => {
              logoutCalls++;
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
    return {
      fixture,
      element: fixture.nativeElement as HTMLElement,
      logoutCalls: () => logoutCalls,
    };
  }

 

  it('shows the user name', () => {
    const { element } = setup();
    expect(element.querySelector('.user-name')?.textContent).toContain('Lotfi');
  });

  it('shows the first letter of the name in the avatar', () => {
    const { element } = setup();
    expect(element.querySelector('.avatar')?.textContent?.trim()).toBe('L');
  });

  it('calls logout when the button is clicked', async () => {
    const { fixture, element, logoutCalls } = setup();
    element.querySelector<HTMLButtonElement>('button.logout')!.click();
    await fixture.whenStable();
    expect(logoutCalls()).toBe(1);
  });

  it('shows the main links', () => {
    const { element } = setup();
    const labels = Array.from(element.querySelectorAll('.links a')).map((a) =>
      a.textContent?.trim(),
    );
    expect(labels).toEqual([
      'Tableau de bord',
      'Dépenses',
      'Catégories',
      'Budgets',
      'Prévues',
       'Importer',
      'Rapports',
    ]);
  });
});
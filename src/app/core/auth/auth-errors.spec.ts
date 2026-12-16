// core/auth/auth-errors.spec.ts
import { toFrenchAuthMessage } from './auth-errors';

describe('toFrenchAuthMessage', () => {
  const fallback = 'Une erreur est survenue. Veuillez réessayer.';

  it('translates an invalid email', () => {
    expect(toFrenchAuthMessage({ code: 'auth/invalid-email' })).toBe(
      "L'adresse email n'est pas valide."
    );
  });

  it('does not reveal whether the account exists (login errors)', () => {
    const expected = 'Email ou mot de passe incorrect.';
    expect(toFrenchAuthMessage({ code: 'auth/user-not-found' })).toBe(expected);
    expect(toFrenchAuthMessage({ code: 'auth/wrong-password' })).toBe(expected);
    expect(toFrenchAuthMessage({ code: 'auth/invalid-credential' })).toBe(expected);
  });

  it('translates an already used email', () => {
    expect(toFrenchAuthMessage({ code: 'auth/email-already-in-use' })).toBe(
      'Un compte existe déjà avec cette adresse email.'
    );
  });

  it('translates a weak password', () => {
    expect(toFrenchAuthMessage({ code: 'auth/weak-password' })).toContain('trop faible');
  });

  it('translates too many requests', () => {
    expect(toFrenchAuthMessage({ code: 'auth/too-many-requests' })).toContain(
      'Trop de tentatives'
    );
  });

  it('translates a network failure', () => {
    expect(toFrenchAuthMessage({ code: 'auth/network-request-failed' })).toContain('réseau');
  });

  it('translates expired and invalid action links', () => {
    expect(toFrenchAuthMessage({ code: 'auth/expired-action-code' })).toContain('expiré');
    expect(toFrenchAuthMessage({ code: 'auth/invalid-action-code' })).toContain('pas valide');
  });

  it('returns the fallback for an unknown code', () => {
    expect(toFrenchAuthMessage({ code: 'auth/something-new' })).toBe(fallback);
  });

  it('returns the fallback when there is no code', () => {
    expect(toFrenchAuthMessage(new Error('boom'))).toBe(fallback);
    expect(toFrenchAuthMessage({ code: 42 })).toBe(fallback);
  });

  it('returns the fallback for null, undefined and strings', () => {
    expect(toFrenchAuthMessage(null)).toBe(fallback);
    expect(toFrenchAuthMessage(undefined)).toBe(fallback);
    expect(toFrenchAuthMessage('auth/invalid-email')).toBe(fallback);
  });
});
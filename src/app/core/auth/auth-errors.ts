// core/auth/auth-errors.ts
// Translates Firebase Authentication errors into French messages for the UI.
// No firebase/* import here: only AuthService may import Firebase,
// so we read the `code` property structurally.

const DEFAULT_MESSAGE = 'Une erreur est survenue. Veuillez réessayer.';

const AUTH_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  'auth/invalid-email': "L'adresse email n'est pas valide.",
  'auth/missing-email': 'Veuillez saisir votre adresse email.',
  'auth/missing-password': 'Veuillez saisir votre mot de passe.',
  'auth/user-disabled': 'Ce compte a été désactivé.',
  'auth/user-not-found': 'Email ou mot de passe incorrect.',
  'auth/wrong-password': 'Email ou mot de passe incorrect.',
  'auth/invalid-credential': 'Email ou mot de passe incorrect.',
  'auth/email-already-in-use': 'Un compte existe déjà avec cette adresse email.',
  'auth/weak-password': 'Le mot de passe est trop faible (6 caractères minimum).',
  'auth/too-many-requests':
    'Trop de tentatives. Veuillez patienter quelques minutes avant de réessayer.',
  'auth/network-request-failed':
    'Problème de connexion réseau. Vérifiez votre connexion internet.',
  'auth/operation-not-allowed': "Cette méthode de connexion n'est pas activée.",
  'auth/requires-recent-login':
    'Pour des raisons de sécurité, veuillez vous reconnecter puis réessayer.',
  'auth/expired-action-code': 'Ce lien a expiré. Veuillez en demander un nouveau.',
  'auth/invalid-action-code': "Ce lien n'est pas valide ou a déjà été utilisé.",
};

function readCode(error: unknown): string | null {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : null;
  }
  return null;
}

/** Returns a French message for any error thrown by Firebase Auth. */
export function toFrenchAuthMessage(error: unknown): string {
  const code = readCode(error);
  return (code && AUTH_ERROR_MESSAGES[code]) || DEFAULT_MESSAGE;
}
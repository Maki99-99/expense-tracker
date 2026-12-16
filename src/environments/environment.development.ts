// Development settings (local emulators). Firebase web config is public: Security Rules protect the data.
export const environment = {
  production: false,
  useEmulators: true,
  firebase: {
    apiKey: 'AIzaSyAGX8SN3T1xIx1I5ZC7X423kGAoAGp09ek',
    authDomain: 'expense-tracker-a50f5.firebaseapp.com',
    projectId: 'expense-tracker-a50f5',
    storageBucket: 'expense-tracker-a50f5.firebasestorage.app',
    messagingSenderId: '549007497250',
    appId: '1:549007497250:web:c65c51c4ce2df04dd0927b',
  },
};
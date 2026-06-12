import auth from '@react-native-firebase/auth';

export function signInWithEmail(email, password) {
  return auth().signInWithEmailAndPassword(email.trim(), password);
}

export function subscribeToAuthState(callback) {
  return auth().onAuthStateChanged(callback);
}

export function getCurrentUser() {
  return auth().currentUser;
}

export function signOut() {
  return auth().signOut();
}

export function getAuthErrorMessage(error) {
  const code = error?.code ?? '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
      return 'No account found with this email.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again.';
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection.';
    default:
      return error?.message || 'Sign in failed. Please try again.';
  }
}

import { useCallback, useState } from 'react';

import { getAuthErrorMessage, signInWithEmail } from '../firebase/auth';
import { saveUserAccountOnLogin } from '../firebase/profileFirestore';
import { ROOT_ROUTES } from '../navigation/routeNames';

export function useLoginViewModel(navigation) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignIn = useCallback(async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const userCredential = await signInWithEmail(email, password);
      const user = userCredential.user;

      console.log('========== FIREBASE LOGIN ==========');
      console.log('uid:', user?.uid);
      console.log('email:', user?.email);
      console.log('displayName:', user?.displayName);
      console.log('emailVerified:', user?.emailVerified);
      console.log('phoneNumber:', user?.phoneNumber);
      console.log('creationTime:', user?.metadata?.creationTime);
      console.log('lastSignInTime:', user?.metadata?.lastSignInTime);
      console.log(
        'Firestore path:',
        user?.uid ? `users/${user.uid}` : '(no uid)',
      );
      console.log(
        'Firestore medical path:',
        user?.uid ? `userMedicalinfo/${user.uid}` : '(no uid)',
      );
      console.log(
        'full Firebase user:',
        JSON.stringify(
          {
            uid: user?.uid,
            email: user?.email,
            displayName: user?.displayName,
            emailVerified: user?.emailVerified,
            phoneNumber: user?.phoneNumber,
            photoURL: user?.photoURL,
            providerId: user?.providerId,
            isAnonymous: user?.isAnonymous,
            metadata: {
              creationTime: user?.metadata?.creationTime,
              lastSignInTime: user?.metadata?.lastSignInTime,
            },
          },
          null,
          2,
        ),
      );
      console.log('====================================');

      await saveUserAccountOnLogin(user);

      navigation.replace(ROOT_ROUTES.MAIN);
    } catch (err) {
      console.log('Firebase login error:', err?.code, err?.message);
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [email, password, navigation]);

  return {
    email,
    setEmail,
    password,
    setPassword,
    error,
    loading,
    handleSignIn,
  };
}

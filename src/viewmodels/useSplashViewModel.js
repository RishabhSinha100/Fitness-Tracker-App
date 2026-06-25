import { useEffect } from 'react';

import { signOut } from '../firebase/auth';
import { ROOT_ROUTES } from '../navigation/routeNames';

const SPLASH_MS = 2000;

export function useSplashViewModel(navigation) {
  useEffect(() => {
    signOut().catch(() => {});

    const timer = setTimeout(() => {
      navigation.replace(ROOT_ROUTES.LANDING);
    }, SPLASH_MS);

    return () => clearTimeout(timer);
  }, [navigation]);
}

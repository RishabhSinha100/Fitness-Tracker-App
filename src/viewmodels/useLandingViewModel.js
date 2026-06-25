import { useCallback } from 'react';

import { ROOT_ROUTES } from '../navigation/routeNames';

export function useLandingViewModel(navigation) {
  const handleContinue = useCallback(() => {
    navigation.replace(ROOT_ROUTES.LOGIN);
  }, [navigation]);

  return { handleContinue };
}

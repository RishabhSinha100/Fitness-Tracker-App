import { CommonActions, useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import {
  getCurrentUser,
  signOut,
  subscribeToAuthState,
} from '../firebase/auth';
import { ROOT_ROUTES } from '../navigation/routeNames';
import { moderateScale, verticalScale } from '../utils/scaling';

/** Usable content height on a 812pt-tall phone (after header + tab bar). */
const CONTENT_GUIDELINE = 620;

function getInitials(email) {
  if (!email) {
    return '?';
  }
  const local = email.split('@')[0] || '';
  const parts = local.split(/[._-]/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return local.slice(0, 2).toUpperCase() || '?';
}

function formatMemberSince(isoString) {
  if (!isoString) {
    return '—';
  }
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

function useProfileLayout(contentTop, contentBottom) {
  const { height: windowHeight } = useWindowDimensions();

  return useMemo(() => {
    const usable = windowHeight - contentTop - contentBottom;
    const scale = Math.min(Math.max(usable / CONTENT_GUIDELINE, 0.72), 1.1);
    const s = (size) => moderateScale(size * scale);
    const vs = (size) => verticalScale(size * scale);

    return {
      scale,
      pageTitleSize: s(26),
      pageTitleLine: s(32),
      avatarSize: s(64),
      avatarFont: s(22),
      emailFont: s(14),
      emailLine: s(18),
      badgeIcon: s(12),
      badgeFont: s(11),
      profilePadV: vs(14),
      profilePadH: s(16),
      profileGap: vs(10),
      cardRadius: s(16),
      borderWidth: Math.max(moderateScale(1), s(1)),
      sectionLabelFont: s(11),
      sectionGap: vs(6),
      blockGap: vs(8),
      titleSpacing: vs(18),
      infoIcon: s(15),
      infoIconWrap: s(20),
      infoLabelFont: s(10),
      infoValueFont: s(11),
      infoValueLine: s(14),
      infoRowPadV: vs(5),
      infoRowPadH: s(12),
      rowGap: s(8),
      menuIcon: s(17),
      chevron: s(15),
      menuRowHeight: vs(38),
      menuFont: s(13),
      signOutHeight: vs(40),
      signOutFont: s(13),
    };
  }, [windowHeight, contentTop, contentBottom]);
}

export function useProfileViewModel(contentTop, contentBottom) {
  const layout = useProfileLayout(contentTop, contentBottom);
  const navigation = useNavigation();
  const [user, setUser] = useState(getCurrentUser);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState(setUser);
    return unsubscribe;
  }, []);

  const email = user?.email ?? 'Not signed in';
  const initials = useMemo(() => getInitials(user?.email), [user?.email]);
  const memberSince = formatMemberSince(user?.metadata?.creationTime);

  const goToTab = useCallback(
    (tabName) => {
      const parent = navigation.getParent();
      if (parent?.jumpTo) {
        parent.jumpTo(tabName);
        return;
      }
      navigation.navigate(tabName);
    },
    [navigation],
  );

  const handleSignOut = useCallback(async () => {
    if (signingOut) {
      return;
    }

    setSigningOut(true);

    try {
      await signOut();
      const rootNav =
        navigation.getParent()?.getParent?.() ?? navigation.getParent();
      if (rootNav) {
        rootNav.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: ROOT_ROUTES.LOGIN }],
          }),
        );
      }
    } finally {
      setSigningOut(false);
    }
  }, [navigation, signingOut]);

  return {
    layout,
    user,
    signingOut,
    email,
    initials,
    memberSince,
    goToTab,
    handleSignOut,
  };
}

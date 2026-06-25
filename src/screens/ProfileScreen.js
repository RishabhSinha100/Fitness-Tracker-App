import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { TAB_ROUTES } from '../navigation/routeNames';
import { useProfileViewModel } from '../viewmodels/useProfileViewModel';
import { Colors, PrimarySurface } from '../theme/colors';
import { Spacing } from '../theme/spacing';
import { fontFamily } from '../theme/typography';

const ACCENT = Colors.primary;

export default function ProfileScreen() {
  const { contentTop, contentBottom } = useLayoutInsets({
    headerSpacing: Spacing.lg,
  });
  const vm = useProfileViewModel(contentTop, contentBottom);

  const {
    layout,
    user,
    signingOut,
    email,
    initials,
    memberSince,
    goToTab,
    handleSignOut,
  } = vm;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: contentTop,
          paddingBottom: contentBottom,
        },
      ]}
    >
      <Text
        style={[
          styles.pageTitle,
          {
            fontSize: layout.pageTitleSize,
            lineHeight: layout.pageTitleLine,
            marginBottom: layout.titleSpacing,
          },
        ]}
      >
        Account
      </Text>

      <View style={[styles.body, { gap: layout.blockGap }]}>
        <View
          style={[
            styles.profileCard,
            {
              borderRadius: layout.cardRadius,
              borderWidth: layout.borderWidth,
              paddingVertical: layout.profilePadV,
              paddingHorizontal: layout.profilePadH,
            },
          ]}
        >
          <View
            style={[
              styles.avatar,
              {
                width: layout.avatarSize,
                height: layout.avatarSize,
                borderRadius: layout.avatarSize / 2,
                borderWidth: layout.borderWidth,
                marginBottom: layout.profileGap,
              },
            ]}
          >
            <Text
              style={[
                styles.avatarText,
                {
                  fontSize: layout.avatarFont,
                  lineHeight: layout.avatarFont * 1.15,
                },
              ]}
            >
              {initials}
            </Text>
          </View>
          <Text
            style={[
              styles.email,
              {
                fontSize: layout.emailFont,
                lineHeight: layout.emailLine,
              },
            ]}
            numberOfLines={1}
          >
            {email}
          </Text>
          <View
            style={[
              styles.badge,
              {
                marginTop: layout.profileGap,
                paddingHorizontal: layout.infoRowPadH,
                paddingVertical: layout.infoRowPadV,
                borderRadius: layout.cardRadius * 0.65,
                gap: layout.rowGap * 0.5,
              },
            ]}
          >
            <Ionicons
              name="shield-checkmark"
              size={layout.badgeIcon}
              color={ACCENT}
            />
            <Text style={[styles.badgeText, { fontSize: layout.badgeFont }]}>
              Firebase member
            </Text>
          </View>
        </View>

        <View style={[styles.detailsBlock, { gap: layout.sectionGap }]}>
          <Text
            style={[styles.sectionLabel, { fontSize: layout.sectionLabelFont }]}
          >
            Details
          </Text>
          <View
            style={[
              styles.infoCard,
              {
                borderRadius: layout.cardRadius * 0.85,
                borderWidth: layout.borderWidth,
              },
            ]}
          >
            <InfoRow
              layout={layout}
              icon="mail-outline"
              label="Email"
              value={email}
            />
            <View
              style={[
                styles.divider,
                {
                  height: layout.borderWidth,
                  marginHorizontal: layout.infoRowPadH,
                },
              ]}
            />
            <InfoRow
              layout={layout}
              icon="calendar-outline"
              label="Member since"
              value={memberSince}
            />
            <View
              style={[
                styles.divider,
                {
                  height: layout.borderWidth,
                  marginHorizontal: layout.infoRowPadH,
                },
              ]}
            />
            <InfoRow
              layout={layout}
              icon="finger-print-outline"
              label="User ID"
              value={user?.uid ? `${user.uid.slice(0, 12)}…` : '—'}
            />
          </View>
        </View>

        <View style={[styles.actionsBlock, { gap: layout.sectionGap }]}>
          <Text
            style={[styles.sectionLabel, { fontSize: layout.sectionLabelFont }]}
          >
            Actions
          </Text>

          <View style={{ gap: layout.rowGap * 0.5 }}>
            <MenuRow
              layout={layout}
              icon="person-outline"
              label="Edit profile"
              onPress={() => goToTab(TAB_ROUTES.ADD)}
            />
            <MenuRow
              layout={layout}
              icon="settings-outline"
              label="Settings"
              onPress={() => goToTab(TAB_ROUTES.NUTRITION)}
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.signOutButton,
              {
                minHeight: layout.signOutHeight,
                borderRadius: layout.cardRadius * 0.85,
                gap: layout.rowGap * 0.5,
                marginTop: layout.rowGap * 0.5,
              },
              pressed && styles.signOutPressed,
              signingOut && styles.signOutDisabled,
            ]}
            onPress={handleSignOut}
            disabled={signingOut}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
          >
            {signingOut ? (
              <ActivityIndicator color={Colors.text} size="small" />
            ) : (
              <>
                <Ionicons
                  name="log-out-outline"
                  size={layout.menuIcon}
                  color={Colors.text}
                />
                <Text
                  style={[styles.signOutText, { fontSize: layout.signOutFont }]}
                >
                  Sign out
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function InfoRow({ layout, icon, label, value }) {
  return (
    <View
      style={[
        styles.infoRow,
        {
          paddingHorizontal: layout.infoRowPadH,
          paddingVertical: layout.infoRowPadV,
          gap: layout.rowGap,
          flex: 1,
        },
      ]}
    >
      <View
        style={[
          styles.infoIconWrap,
          { width: layout.infoIconWrap },
        ]}
      >
        <Ionicons name={icon} size={layout.infoIcon} color={ACCENT} />
      </View>
      <View style={styles.infoTextWrap}>
        <Text
          style={[styles.infoLabel, { fontSize: layout.infoLabelFont }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        <Text
          style={[
            styles.infoValue,
            {
              fontSize: layout.infoValueFont,
              lineHeight: layout.infoValueLine,
            },
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

function MenuRow({ layout, icon, label, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        {
          minHeight: layout.menuRowHeight,
          borderRadius: layout.cardRadius * 0.85,
          borderWidth: layout.borderWidth,
          paddingHorizontal: layout.infoRowPadH,
        },
        pressed && styles.menuRowPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[styles.menuLeft, { gap: layout.rowGap }]}>
        <Ionicons name={icon} size={layout.menuIcon} color={Colors.text} />
        <Text
          style={[styles.menuText, { fontSize: layout.menuFont }]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={layout.chevron}
        color={Colors.textDim}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.screen,
  },
  pageTitle: {
    color: Colors.text,
    fontFamily: fontFamily.bold,
    includeFontPadding: false,
  },
  body: {
    flex: 1,
    minHeight: 0,
  },
  profileCard: {
    flexShrink: 1,
    alignItems: 'center',
    backgroundColor: Colors.trackerCard,
    borderColor: Colors.borderInput,
  },
  avatar: {
    backgroundColor: Colors.trackerCardInner,
    borderColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: ACCENT,
    fontFamily: fontFamily.heavy,
    includeFontPadding: false,
  },
  email: {
    alignSelf: 'stretch',
    color: Colors.text,
    fontFamily: fontFamily.semibold,
    textAlign: 'center',
    includeFontPadding: false,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PrimarySurface.fill12,
  },
  badgeText: {
    color: ACCENT,
    fontFamily: fontFamily.semibold,
    includeFontPadding: false,
  },
  detailsBlock: {
    flex: 1,
    minHeight: 0,
  },
  sectionLabel: {
    color: Colors.textMuted,
    fontFamily: fontFamily.semibold,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    includeFontPadding: false,
  },
  infoCard: {
    flex: 1,
    minHeight: 0,
    backgroundColor: Colors.trackerCard,
    borderColor: Colors.borderInput,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  infoLabel: {
    color: Colors.textMuted,
    fontFamily: fontFamily.regular,
    includeFontPadding: false,
  },
  infoValue: {
    color: Colors.text,
    fontFamily: fontFamily.medium,
    includeFontPadding: false,
  },
  divider: {
    backgroundColor: Colors.borderInput,
  },
  actionsBlock: {
    flexShrink: 0,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.trackerCard,
    borderColor: Colors.borderInput,
  },
  menuRowPressed: {
    opacity: 0.85,
  },
  menuLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  menuText: {
    flex: 1,
    color: Colors.text,
    fontFamily: fontFamily.medium,
    includeFontPadding: false,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
  },
  signOutPressed: {
    opacity: 0.88,
  },
  signOutDisabled: {
    opacity: 0.75,
  },
  signOutText: {
    color: Colors.text,
    fontFamily: fontFamily.semibold,
    includeFontPadding: false,
  },
});

import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Radius, Spacing } from '../theme/spacing';
import { useLoginViewModel } from '../viewmodels/useLoginViewModel';
import { fontFamily, fontSize, Fonts, Typography } from '../theme/typography';
import { Colors } from '../theme/colors';
import { moderateScale } from '../utils/scaling';

const ACCENT = Colors.primary;

export default function LoginScreen({ navigation }) {
  const {
    email,
    setEmail,
    password,
    setPassword,
    error,
    loading,
    handleSignIn,
  } = useLoginViewModel(navigation);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.logo}>X FITNESS</Text>
          <Text style={styles.subtitle}>Sign in to continue</Text>

          <View style={styles.form}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor="#6b7280"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              editable={!loading}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor="#6b7280"
              secureTextEntry
              autoCapitalize="none"
              textContentType="password"
              editable={!loading}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSignIn}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Sign in</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.screen,
    paddingBottom: Spacing['4xl'],
    justifyContent: 'center',
  },
  logo: {
    color: ACCENT,
    fontSize: Typography.logo,
    fontFamily: fontFamily.heavy,
    letterSpacing: 2,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: Spacing.md,
    marginBottom: moderateScale(40),
    color: '#9ca3af',
    fontSize: Typography.subtitle,
    textAlign: 'center',
    letterSpacing: 1,
  },
  form: {
    width: '100%',
  },
  label: {
    color: '#e5e7eb',
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    marginBottom: Spacing.sm,
  },
  input: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#302d2d',
    borderRadius: Radius.md,
    color: '#fff',
    fontFamily: Fonts.regular,
    fontSize: fontSize.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.base,
    marginBottom: Spacing.xl,
  },
  error: {
    color: '#f87171',
    fontSize: fontSize.md,
    marginBottom: Spacing.lg,
    lineHeight: moderateScale(20),
  },
  button: {
    marginTop: Spacing.sm,
    backgroundColor: ACCENT,
    paddingVertical: Spacing.base,
    borderRadius: Radius.lg,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.75,
  },
  buttonText: {
    color: '#fff',
    fontSize: Typography.button,
    fontFamily: fontFamily.semibold,
  },
});

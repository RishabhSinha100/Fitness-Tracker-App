import React, { useCallback, useState } from 'react';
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

import { getAuthErrorMessage, signInWithEmail } from '../firebase/auth';
import { saveUserAccountOnLogin } from '../firebase/profileFirestore';
import { ROOT_ROUTES } from '../navigation/routeNames';
import { Radius, Spacing } from '../theme/spacing';
import { fontFamily, fontSize, Fonts, Typography } from '../theme/typography';
import { Colors } from '../theme/colors';
import { moderateScale } from '../utils/scaling';

const ACCENT = Colors.primary;

export default function LoginScreen({ navigation }) {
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

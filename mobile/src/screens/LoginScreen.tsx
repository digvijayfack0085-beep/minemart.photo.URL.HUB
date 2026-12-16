import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/useAuth';
import type { AuthStackParamList } from '../navigation/types';
import { configIssues } from '../services/supabaseClient';
import { useTheme } from '../theme/ThemeContext';
import { getFriendlyErrorMessage } from '../utils/format';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { isConfigured, authError, login, clearAuthError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleLogin = async () => {
    clearAuthError();
    setLocalError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setLocalError(getFriendlyErrorMessage(err, 'Invalid administrator credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandBlock}>
            <View style={[styles.logoBox, { backgroundColor: colors.primaryButton }]}>
              <Text style={[styles.logoText, { color: colors.primaryButtonText }]}>M</Text>
            </View>
            <Text style={[styles.brandTitle, { color: colors.textPrimary }]}>
              MineMart Image Hub
            </Text>
            <Text style={[styles.brandSubtitle, { color: colors.textSecondary }]}>
              Private mobile image hosting & URL manager
            </Text>
          </View>

          {!isConfigured ? (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.warningHeader}>
                <Ionicons name="settings-outline" size={20} color={colors.warning} />
                <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                  Supabase Configuration Required
                </Text>
              </View>
              {configIssues.length > 0 ? (
                <View
                  style={[
                    styles.errorBox,
                    { backgroundColor: colors.warningBg, borderColor: colors.warningBorder },
                  ]}
                >
                  <Text style={[styles.errorText, { color: colors.warning }]}>
                    {configIssues.join('\n')}
                  </Text>
                </View>
              ) : null}
              <Text style={[styles.helperText, { color: colors.textSecondary }]}>
                Create a <Text style={styles.mono}>mobile/.env</Text> file from{' '}
                <Text style={styles.mono}>mobile/.env.example</Text> using your existing Supabase project URL and publishable anon key:
              </Text>
              <View
                style={[
                  styles.codeBox,
                  { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.codeText, { color: colors.textPrimary }]}>
                  EXPO_PUBLIC_SUPABASE_URL=...{'\n'}
                  EXPO_PUBLIC_SUPABASE_ANON_KEY=...{'\n'}
                  EXPO_PUBLIC_SHORT_URL_BASE=https://img.minemart.in
                </Text>
              </View>
            </View>
          ) : (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.lockHeader}>
                <Ionicons name="lock-closed-outline" size={14} color={colors.textMuted} />
                <Text style={[styles.lockLabel, { color: colors.textSecondary }]}>
                  Administrator Sign In
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Email Address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  placeholder="admin@minemart.com"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      color: colors.textPrimary,
                      backgroundColor: colors.surfaceSecondary,
                      borderColor: colors.border,
                    },
                  ]}
                />
              </View>

              <View style={styles.field}>
                <View style={styles.passwordRow}>
                  <Text style={[styles.label, { color: colors.textPrimary }]}>Password</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
                    <Text style={[styles.forgotLink, { color: colors.accent }]}>
                      Forgot password?
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.passwordInputWrap}>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    textContentType="password"
                    placeholder="Enter password"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.input,
                      styles.passwordInput,
                      {
                        color: colors.textPrimary,
                        backgroundColor: colors.surfaceSecondary,
                        borderColor: colors.border,
                      },
                    ]}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    style={styles.eyeButton}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {displayError ? (
                <View
                  style={[
                    styles.errorBox,
                    { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
                  ]}
                >
                  <Ionicons name="alert-circle" size={16} color={colors.danger} />
                  <Text style={[styles.errorText, { color: colors.danger }]}>{displayError}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => void handleLogin()}
                disabled={submitting}
                style={[
                  styles.submitBtn,
                  { backgroundColor: colors.primaryButton, opacity: submitting ? 0.6 : 1 },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.primaryButtonText} />
                ) : (
                  <Text style={[styles.submitBtnText, { color: colors.primaryButtonText }]}>
                    Sign In
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          <Text style={[styles.footerNote, { color: colors.textMuted }]}>
            Authorized MineMart administrator access only. Public registration is disabled.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 20,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 8,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  logoText: {
    fontSize: 20,
    fontWeight: '700',
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  brandSubtitle: {
    fontSize: 14,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  helperText: {
    fontSize: 13,
    lineHeight: 19,
  },
  mono: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  codeBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  codeText: {
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 18,
  },
  lockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  forgotLink: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  passwordInputWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeButton: {
    position: 'absolute',
    right: 12,
    padding: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  submitBtn: {
    minHeight: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 17,
  },
});

import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { requestPasswordReset } from '../services/authService';
import { shortUrlBase, STORAGE_BUCKET } from '../services/supabaseClient';
import { type ThemePreference, useTheme } from '../theme/ThemeContext';
import { getFriendlyErrorMessage } from '../utils/format';

export function ProfileScreen() {
  const { colors, preference, setPreference } = useTheme();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [sendingReset, setSendingReset] = useState(false);

  const themeOptions: { key: ThemePreference; label: string }[] = [
    { key: 'system', label: 'System' },
    { key: 'light', label: 'Light' },
    { key: 'dark', label: 'Dark' },
  ];

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    try {
      await requestPasswordReset(user.email);
      showToast('Password reset email sent to your admin email.');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not send reset email.'), 'error');
    } finally {
      setSendingReset(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      showToast('Signed out.', 'info');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Failed to sign out.'), 'error');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Profile & Settings</Text>

        {/* Admin Account Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.accountRow}>
            <View style={[styles.avatar, { backgroundColor: colors.primaryButton }]}>
              <Text style={[styles.avatarText, { color: colors.primaryButtonText }]}>M</Text>
            </View>
            <View style={styles.accountInfo}>
              <Text style={[styles.accountRole, { color: colors.textSecondary }]}>
                MineMart Administrator
              </Text>
              <Text style={[styles.accountEmail, { color: colors.textPrimary }]} numberOfLines={1}>
                {user?.email ?? 'Admin'}
              </Text>
            </View>
          </View>
        </View>

        {/* Appearance Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Appearance</Text>
          <View
            style={[
              styles.segmented,
              { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
            ]}
          >
            {themeOptions.map((opt) => {
              const active = preference === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => setPreference(opt.key)}
                  style={[
                    styles.segBtn,
                    active && { backgroundColor: colors.surface },
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      { color: active ? colors.textPrimary : colors.textSecondary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Storage & Short URL Configuration */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Backend & Short URL Domain
          </Text>
          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, { color: colors.textSecondary }]}>Storage Bucket</Text>
            <Text style={[styles.infoVal, { color: colors.textPrimary }]}>{STORAGE_BUCKET}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoKey, { color: colors.textSecondary }]}>Short URL Base</Text>
            <Text
              style={[
                styles.infoVal,
                { color: shortUrlBase ? colors.textPrimary : colors.warning },
              ]}
              numberOfLines={1}
            >
              {shortUrlBase || 'Not configured'}
            </Text>
          </View>
        </View>

        {/* Security Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => void handlePasswordReset()}
            disabled={sendingReset}
            style={[
              styles.actionBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {sendingReset ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <>
                <Ionicons name="key-outline" size={18} color={colors.textPrimary} />
                <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>
                  Send Password Reset Email
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => void handleSignOut()}
            style={[
              styles.actionBtn,
              { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder },
            ]}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={[styles.actionBtnText, { color: colors.danger }]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '700' },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '700' },
  accountInfo: { flex: 1, minWidth: 0 },
  accountRole: { fontSize: 12 },
  accountEmail: { fontSize: 15, fontWeight: '600', marginTop: 2 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 7,
    alignItems: 'center',
  },
  segText: { fontSize: 13, fontWeight: '600' },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  infoKey: { fontSize: 13 },
  infoVal: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  actions: { gap: 10 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnText: { fontSize: 14, fontWeight: '600' },
});

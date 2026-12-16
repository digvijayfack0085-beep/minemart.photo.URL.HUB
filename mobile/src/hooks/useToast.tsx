import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastState {
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const hideToast = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [opacity]);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'success') => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ message, variant });
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      timerRef.current = setTimeout(hideToast, 3200);
    },
    [hideToast, opacity]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      <View style={styles.container}>
        {children}
        {toast ? (
          <Animated.View
            style={[
              styles.toastWrapper,
              { bottom: Math.max(insets.bottom + 72, 84), opacity },
            ]}
            pointerEvents="box-none"
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={hideToast}
              style={[
                styles.toastCard,
                {
                  backgroundColor: colors.surface,
                  borderColor:
                    toast.variant === 'error'
                      ? colors.dangerBorder
                      : toast.variant === 'info'
                      ? colors.border
                      : colors.successBorder,
                },
              ]}
            >
              <Ionicons
                name={
                  toast.variant === 'error'
                    ? 'alert-circle'
                    : toast.variant === 'info'
                    ? 'information-circle'
                    : 'checkmark-circle'
                }
                size={18}
                color={
                  toast.variant === 'error'
                    ? colors.danger
                    : toast.variant === 'info'
                    ? colors.accent
                    : colors.success
                }
              />
              <Text style={[styles.toastText, { color: colors.textPrimary }]} numberOfLines={3}>
                {toast.message}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  toastWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 100,
    alignItems: 'center',
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    maxWidth: 460,
    width: '100%',
  },
  toastText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
});

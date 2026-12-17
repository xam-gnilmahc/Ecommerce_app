import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BRAND, BRAND_TEXT, FONT, SHADOWS } from '../../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  closeLabel?: string;
  children: React.ReactNode;
  /** clear + apply footer used by the filter sheets */
  clearLabel?: string;
  clearDisabled?: boolean;
  onClear?: () => void;
  applyLabel?: string;
  onApply?: () => void;
  /** custom footer row (e.g. Cancel/Save); replaces clear/apply */
  footer?: React.ReactNode;
  /** keep the keyboard off form fields on iOS */
  keyboardAvoiding?: boolean;
  /** extra padding under the footer, on top of the safe area */
  bottomInset?: number;
};

// shared modal sheet: backdrop, grabber, titled header, scrollable body, footer
export const BottomSheet = ({
  visible,
  onClose,
  title,
  subtitle,
  closeLabel = 'Close',
  children,
  clearLabel = 'Clear all',
  clearDisabled,
  onClear,
  applyLabel = 'Apply',
  onApply,
  footer,
  keyboardAvoiding,
  bottomInset,
}: Props) => {
  const insets = useSafeAreaInsets();
  const paddingBottom = bottomInset ?? insets.bottom + 16;

  const sheet = (
    <>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom }]}>
        <View style={styles.grabber} />
        <View style={styles.sheetHeader}>
          <View style={styles.sheetHeaderText}>
            <Text style={styles.sheetTitle}>{title}</Text>
            {subtitle ? (
              <Text style={styles.sheetSubtitle}>{subtitle}</Text>
            ) : null}
          </View>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel={closeLabel}
          >
            <Ionicons name="close" size={18} color={BRAND.ink} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.sheetBody}
        >
          {children}
        </ScrollView>

        {footer ? (
          <View style={styles.sheetFooter}>{footer}</View>
        ) : onClear || onApply ? (
          <View style={styles.sheetFooter}>
            {onClear ? (
              <TouchableOpacity
                style={[
                  styles.clearBtn,
                  clearDisabled && styles.clearBtnDisabled,
                ]}
                onPress={onClear}
                disabled={clearDisabled}
                accessibilityRole="button"
                accessibilityLabel="Clear selected filters"
              >
                <Text
                  style={[
                    styles.clearText,
                    clearDisabled && styles.clearTextDisabled,
                  ]}
                >
                  {clearLabel}
                </Text>
              </TouchableOpacity>
            ) : null}
            {onApply ? (
              <TouchableOpacity
                style={styles.applyBtn}
                onPress={onApply}
                accessibilityRole="button"
                accessibilityLabel="Apply filters"
              >
                <Text style={styles.applyText}>{applyLabel}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>
    </>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      {keyboardAvoiding ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.kav}
        >
          {sheet}
        </KeyboardAvoidingView>
      ) : (
        sheet
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  kav: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.32)',
  },
  sheet: {
    backgroundColor: BRAND.background,
    maxHeight: '76%',
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    ...SHADOWS.sheet,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: BRAND.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  sheetHeaderText: { flex: 1, paddingRight: 12 },
  sheetTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.md,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: BRAND.ink,
  },
  sheetSubtitle: {
    marginTop: 4,
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    color: BRAND.muted,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: { paddingTop: 18, paddingBottom: 4 },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BRAND.border,
    gap: 10,
  },
  clearBtn: {
    height: 48,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 999,
  },
  clearBtnDisabled: { opacity: 0.5 },
  clearText: { fontFamily: FONT, fontSize: BRAND_TEXT.sm, color: BRAND.ink },
  clearTextDisabled: { color: BRAND.muted },
  applyBtn: {
    flex: 1,
    height: 48,
    backgroundColor: BRAND.ink,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    color: '#FFFFFF',
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { launchImageLibrary } from 'react-native-image-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../../context/AuthContext';
import { useUpdateProfilePicture } from '../../queries/useProfileQueries';
import { BRAND, BRAND_TEXT, FONT } from '../../theme';
import { AppButton, ScreenWrapper } from '../../components/common';

const getInitials = (name?: string, email?: string): string => {
  const clean = (name || '').trim();
  if (clean) {
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (email) return email.slice(0, 2).toUpperCase();
  return 'U';
};

const ProfileScreen = () => {
  const { user, logout } = useAuth();
  const tabBarHeight = useBottomTabBarHeight();
  const [signingOut, setSigningOut] = useState(false);
  const [uploading, setUploading] = useState(false);
  const updateProfilePicture = useUpdateProfilePicture();

  const initials = getInitials(user?.name, user?.email);
  const hasPhoto = !!user?.profile && user.profile.startsWith('http');

  // open the phone photo library, then upload the chosen picture. The new
  // URL is saved on the user row and the auth user is refreshed on success.
  const pickPhoto = async () => {
    if (uploading) return;
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      if (result.didCancel) return;
      if (result.errorCode) {
        Alert.alert(
          'Could not open photos',
          result.errorMessage || 'Try again in a moment.',
        );
        return;
      }
      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      setUploading(true);
      await updateProfilePicture.mutateAsync({
        uri: asset.uri,
        type: asset.type,
        fileName: asset.fileName,
        fileSize: asset.fileSize,
      });
    } catch (error: any) {
      Alert.alert(
        'Could not update photo',
        error?.message || 'Try again in a moment.',
      );
    } finally {
      setUploading(false);
    }
  };

  const signOut = async () => {
    setSigningOut(true);
    try {
      // AuthContext handles the sign-out and clears the TanStack cache
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  // confirm first so a stray tap doesn't end the session
  const confirmSignOut = () => {
    Alert.alert('Sign out?', 'You will need to sign in again to use the app.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: tabBarHeight + 40 },
        ]}
      >
        <View style={styles.card}>
          <View style={styles.avatarWrap}>
            <TouchableOpacity
              style={styles.avatar}
              onPress={pickPhoto}
              disabled={uploading}
              accessibilityRole="button"
              accessibilityLabel="Change profile picture"
              accessibilityState={{ disabled: uploading, busy: uploading }}
            >
              {hasPhoto ? (
                <Image
                  source={{ uri: user!.profile }}
                  style={styles.avatarImage}
                />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
              {uploading && (
                <View style={styles.avatarLoading}>
                  <ActivityIndicator color={BRAND.ink} />
                </View>
              )}
            </TouchableOpacity>
            <View style={styles.editBadge} pointerEvents="none">
              <Ionicons name="pencil" size={11} color={BRAND.onDark} />
            </View>
          </View>

          <Text style={styles.name} numberOfLines={1}>
            {user?.name?.trim() || 'Member'}
          </Text>

          <View style={styles.emailRow}>
            <Ionicons name="mail-outline" size={14} color={BRAND.muted} />
            <Text style={styles.email} numberOfLines={1}>
              {user?.email || 'No email on file'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Account</Text>
              <Text style={styles.metaValue}>Signed in</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaLabel}>Member ID</Text>
              <Text style={styles.metaValue} numberOfLines={1}>
                {user?.id ? user.id.slice(0, 8).toUpperCase() : '—'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.signOutWrap}>
          <AppButton
            label={signingOut ? 'Signing out...' : 'Sign out'}
            onPress={confirmSignOut}
            disabled={signingOut}
            variant="secondary"
            icon="log-out-outline"
          />
          <Text style={styles.hint}>
            Signing out removes your saved session from this device.
          </Text>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  header: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BRAND.border,
  },
  headerTitle: {
    fontFamily: FONT, fontSize: BRAND_TEXT.md,
    fontWeight: '400',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: BRAND.ink,
  },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  card: {
    borderWidth: 1,
    borderColor: BRAND.border,
    borderRadius: 16,
    backgroundColor: BRAND.background,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: BRAND.surface,
    borderWidth: 1.5,
    borderColor: BRAND.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BRAND.ink,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: BRAND.background,
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FONT, fontSize: 32,
    fontWeight: '500',
    letterSpacing: 1,
    color: BRAND.ink,
  },
  name: {
    marginTop: 16,
    fontFamily: FONT, fontSize: BRAND_TEXT.lg,
    fontWeight: '500',
    color: BRAND.ink,
    textAlign: 'center',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  email: {
    marginLeft: 6,
    fontFamily: FONT, fontSize: BRAND_TEXT.sm,
    color: BRAND.muted,
  },
  divider: {
    width: '100%',
    height: StyleSheet.hairlineWidth,
    backgroundColor: BRAND.border,
    marginVertical: 22,
  },
  metaRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  metaItem: { flex: 1 },
  metaLabel: {
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: BRAND.muted,
    marginBottom: 4,
  },
  metaValue: {
    fontFamily: FONT, fontSize: BRAND_TEXT.body,
    color: BRAND.ink,
  },
  signOutWrap: {
    marginTop: 28,
  },
  hint: {
    marginTop: 12,
    fontFamily: FONT, fontSize: BRAND_TEXT.xs,
    lineHeight: 18,
    color: BRAND.muted,
    textAlign: 'center',
  },
});

export default ProfileScreen;

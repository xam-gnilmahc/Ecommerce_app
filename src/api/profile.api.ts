import setting from '../config/setting';
import { apiClient } from './apiClient';
import { UserRow, usersApi } from './users.api';

/**
 * Profile pictures live in the Supabase Storage bucket "profile" (S3
 * compatible), one folder per user:
 *   profile/avatars/<user_id>/<timestamp>-<random>.<ext>
 * Every upload gets a new key, so old objects stay intact and the public URL
 * changes (no stale image cache). The URL is written to `users.profile`.
 */
export const PROFILE_BUCKET = 'profile';
export const PROFILE_PREFIX = 'avatars';
export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES = ['image/jpeg', 'image/png'];
const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

/** The picked image from the phone (react-native-image-picker shape). */
export type ProfileImageInput = {
  uri: string;
  type?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
};

export type ProfilePictureResult = {
  user: UserRow;
  url: string;
  key: string;
};

/** Returns a message when the file is not a valid profile picture, else null. */
export const validateProfileImage = (
  image: ProfileImageInput | null | undefined,
): string | null => {
  if (!image?.uri) return 'Choose an image first';
  const type = image.type || '';
  if (!ALLOWED_TYPES.includes(type)) {
    return 'Use a JPG or PNG image';
  }
  if (image.fileSize && image.fileSize > MAX_PROFILE_IMAGE_BYTES) {
    return 'Image must be 5 MB or smaller';
  }
  return null;
};

const profilePictureKey = (userId: string, image: ProfileImageInput) => {
  const type = image.type || 'image/jpeg';
  const ext =
    EXT_BY_TYPE[type] ||
    (image.fileName?.split('.').pop() || 'jpg').toLowerCase();
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${PROFILE_PREFIX}/${userId}/${unique}.${ext}`;
};

const publicUrlFor = (key: string) => {
  const base = String(setting.SUPABASE_URL || '').replace(/\/+$/, '');
  return `${base}/storage/v1/object/public/${PROFILE_BUCKET}/${key}`;
};

export const profileApi = {
  /**
   * Uploads a new profile picture and stores its public URL on `users.profile`.
   * Existing objects in the bucket are never removed. Returns the updated user.
   */
  uploadPicture: async (
    userId: string,
    userEmail: string | undefined,
    image: ProfileImageInput,
  ): Promise<ProfilePictureResult> => {
    const validationError = validateProfileImage(image);
    if (validationError) throw new Error(validationError);
    if (!userId) {
      throw new Error('You must be signed in to update the profile picture');
    }

    const key = profilePictureKey(userId, image);
    const type = image.type || 'image/jpeg';
    const name = image.fileName || `${key.split('/').pop()}`;

    // Supabase Storage takes the file as multipart FormData. The object name is
    // new every time and upsert is off, so an old picture is never overwritten.
    const form = new FormData();
    form.append('file', {
      uri: image.uri,
      name,
      type,
    } as unknown as Blob);

    await apiClient.post(
      `/storage/v1/object/${PROFILE_BUCKET}/${key}`,
      form,
      { headers: { 'x-upsert': 'false' } },
    );

    const url = publicUrlFor(key);

    // rows created by the app use id = auth user id; older rows may use email
    let updated = await usersApi.updateProfile('id', userId, url);
    if (!updated && userEmail) {
      updated = await usersApi.updateProfile('email', userEmail, url);
    }
    if (!updated) throw new Error('User not found');

    return { user: updated, url, key };
  },
};

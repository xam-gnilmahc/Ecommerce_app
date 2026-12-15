import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  profileApi,
  type ProfileImageInput,
  type ProfilePictureResult,
} from '../api/profile.api';
import { useAuth } from '../context/AuthContext';
import { queryKeys } from './queryKeys';

export const useUpdateProfilePicture = () => {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation<ProfilePictureResult, Error, ProfileImageInput>({
    mutationFn: (image) => {
      if (!user?.id) {
        return Promise.reject(
          new Error('You must be signed in to update the profile picture'),
        );
      }
      return profileApi.uploadPicture(user.id, user.email, image);
    },
    onSuccess: async () => {
      // refresh the current-user state so Home and Profile show the new photo
      if (user?.id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.user.current(user.id),
        });
      }
      await refreshUser();
    },
  });
};

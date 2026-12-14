const STORAGE_BASE_URL =
  'https://fzliiwigydluhgbuvnmr.supabase.co/storage/v1/object/public/productimages/';

// Product images in the database are either a full URL or a file name.
export const getImageUrl = (bannerUrl?: string | null): string => {
  if (!bannerUrl) return '';
  return bannerUrl.startsWith('http')
    ? bannerUrl
    : `${STORAGE_BASE_URL}${bannerUrl}`;
};

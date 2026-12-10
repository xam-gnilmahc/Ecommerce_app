export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ZIP_PATTERN = /^[0-9]{4,10}$/;

export const isEmail = (value?: string): boolean =>
  !!value && EMAIL_PATTERN.test(value.trim());

export const isZipCode = (value?: string): boolean =>
  !!value && ZIP_PATTERN.test(value.trim());

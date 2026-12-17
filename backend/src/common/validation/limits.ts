/**
 * Shared backend validation constants from TDR-022 and
 * PROJECT-TECHNICAL-SPEC "Validation and input limits". Every backend DTO and
 * shared validator reads limits from this file; the frontend mirrors these
 * values in `frontend/src/shared/validation/limits.ts`.
 */
export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 50;
export const USERNAME_ALLOWED_CHARACTERS = 'A-Z a-z 0-9 . _ -';
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

export const FULL_NAME_MIN_LENGTH = 1;
export const FULL_NAME_MAX_LENGTH = 100;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_PRINTABLE_PATTERN = /^[^\p{Cc}\p{Cs}]*$/u;

export const CATEGORY_NAME_AR_MIN_LENGTH = 1;
export const CATEGORY_NAME_AR_MAX_LENGTH = 100;
export const CATEGORY_NAME_EN_MIN_LENGTH = 1;
export const CATEGORY_NAME_EN_MAX_LENGTH = 100;
export const CATEGORY_DESCRIPTION_MAX_LENGTH = 500;

export const ASSET_NAME_MIN_LENGTH = 1;
export const ASSET_NAME_MAX_LENGTH = 100;
export const ASSET_NOTES_MAX_LENGTH = 1_000;

/** 5 MiB is the approved photo test threshold (5 * 1024 * 1024 bytes). */
export const ASSET_PHOTO_MAX_BYTES = 5_242_880;
export const ASSET_PHOTO_ALLOWED_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
] as const;
export type AssetPhotoExtension =
  (typeof ASSET_PHOTO_ALLOWED_EXTENSIONS)[number];
export const ASSET_PHOTO_JPEG_MAGIC_BYTES = [0xff, 0xd8, 0xff] as const;
export const ASSET_PHOTO_PNG_MAGIC_BYTES = [
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
] as const;

export type ValidationErrorCode =
  | 'USERNAME_REQUIRED'
  | 'USERNAME_LENGTH'
  | 'USERNAME_CHARACTERS'
  | 'FULL_NAME_REQUIRED'
  | 'FULL_NAME_LENGTH'
  | 'PASSWORD_REQUIRED'
  | 'PASSWORD_LENGTH'
  | 'PASSWORD_CHARACTERS'
  | 'CATEGORY_NAME_AR_REQUIRED'
  | 'CATEGORY_NAME_AR_LENGTH'
  | 'CATEGORY_NAME_EN_REQUIRED'
  | 'CATEGORY_NAME_EN_LENGTH'
  | 'CATEGORY_DESCRIPTION_LENGTH'
  | 'ASSET_NAME_REQUIRED'
  | 'ASSET_NAME_LENGTH'
  | 'ASSET_NOTES_LENGTH'
  | 'LOCATION_REQUIRED'
  | 'LOCATION_OUTSIDE_KSA'
  | 'PHOTO_REQUIRED'
  | 'PHOTO_TOO_LARGE'
  | 'PHOTO_TYPE_INVALID'
  | 'PHOTO_COUNT_INVALID'
  | 'ASSET_STATUS_INVALID';

export type PhotoValidationErrorCode = Extract<
  ValidationErrorCode,
  | 'PHOTO_REQUIRED'
  | 'PHOTO_TOO_LARGE'
  | 'PHOTO_TYPE_INVALID'
  | 'PHOTO_COUNT_INVALID'
>;

export type PhotoFileValidationErrorCode = Extract<
  PhotoValidationErrorCode,
  'PHOTO_REQUIRED' | 'PHOTO_TOO_LARGE' | 'PHOTO_TYPE_INVALID'
>;

export type LocationValidationErrorCode =
  'LOCATION_REQUIRED' | 'LOCATION_OUTSIDE_KSA';

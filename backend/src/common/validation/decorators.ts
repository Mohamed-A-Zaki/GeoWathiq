import { registerDecorator, type ValidationOptions } from 'class-validator';
import type {
  LocationValidationErrorCode,
  PhotoFileValidationErrorCode,
  PhotoValidationErrorCode,
  ValidationErrorCode,
} from './limits';
import {
  getAssetLocationError,
  getAssetNameError,
  getAssetNotesError,
  getCategoryDescriptionError,
  getCategoryNameArError,
  getCategoryNameEnError,
  getFullNameError,
  getPasswordError,
  getUsernameError,
} from './rules';
import { validatePhotoFile, validatePhotoUpload } from './photo';

type ErrorGetter<TCode extends string> = (value: unknown) => TCode | null;

/**
 * Builds a class-validator property decorator whose failure message is the
 * field-specific SCREAMING_SNAKE code. `validation-error.mapper.ts` maps that
 * message directly to `details[].code`, so every rule resolves to one exact
 * code regardless of the property name.
 */
function createValidationDecorator<TCode extends string>(
  name: string,
  getError: ErrorGetter<TCode>,
) {
  return function decoratorFactory(
    validationOptions?: ValidationOptions,
  ): PropertyDecorator {
    return (object: object, propertyName: string | symbol): void => {
      registerDecorator({
        name,
        target: object.constructor,
        propertyName: propertyName.toString(),
        options: validationOptions,
        validator: {
          validate(value: unknown): boolean {
            return getError(value) === null;
          },
          defaultMessage(args?: { value?: unknown }): string {
            return getError(args?.value) ?? '';
          },
        },
      });
    };
  };
}

/**
 * Username: required, trimmed, 3-50 ASCII `A-Z a-z 0-9 . _ -`, no whitespace.
 * Emits `USERNAME_REQUIRED`, `USERNAME_CHARACTERS`, or `USERNAME_LENGTH`.
 */
export const IsValidUsername = createValidationDecorator<ValidationErrorCode>(
  'isValidUsername',
  getUsernameError,
);

/**
 * Full name: required, trimmed, 1-100 Unicode code points.
 * Emits `FULL_NAME_REQUIRED` or `FULL_NAME_LENGTH`.
 */
export const IsValidFullName = createValidationDecorator<ValidationErrorCode>(
  'isValidFullName',
  getFullNameError,
);

/**
 * Password: required, 8-128 printable code points, never trimmed.
 * Emits `PASSWORD_REQUIRED`, `PASSWORD_LENGTH`, or `PASSWORD_CHARACTERS`.
 */
export const IsValidPassword = createValidationDecorator<ValidationErrorCode>(
  'isValidPassword',
  getPasswordError,
);

/**
 * Category Arabic name: required, trimmed, 1-100 Unicode code points.
 * Emits `CATEGORY_NAME_AR_REQUIRED` or `CATEGORY_NAME_AR_LENGTH`.
 */
export const IsValidCategoryNameAr =
  createValidationDecorator<ValidationErrorCode>(
    'isValidCategoryNameAr',
    getCategoryNameArError,
  );

/**
 * Category English name: required, trimmed, 1-100 Unicode code points.
 * Emits `CATEGORY_NAME_EN_REQUIRED` or `CATEGORY_NAME_EN_LENGTH`.
 */
export const IsValidCategoryNameEn =
  createValidationDecorator<ValidationErrorCode>(
    'isValidCategoryNameEn',
    getCategoryNameEnError,
  );

/**
 * Category description: optional, trimmed, at most 500 Unicode code points.
 * Empty or whitespace-only text passes and becomes null in the DTO/service.
 * Emits `CATEGORY_DESCRIPTION_LENGTH`.
 */
export const IsValidCategoryDescription =
  createValidationDecorator<ValidationErrorCode>(
    'isValidCategoryDescription',
    getCategoryDescriptionError,
  );

/**
 * Asset name: required, trimmed, 1-100 Unicode code points.
 * Emits `ASSET_NAME_REQUIRED` or `ASSET_NAME_LENGTH`.
 */
export const IsValidAssetName = createValidationDecorator<ValidationErrorCode>(
  'isValidAssetName',
  getAssetNameError,
);

/**
 * Asset notes: optional, exact user text (line breaks preserved, never
 * trimmed or silently truncated), at most 1,000 Unicode code points.
 * Emits `ASSET_NOTES_LENGTH`.
 */
export const IsValidAssetNotes = createValidationDecorator<ValidationErrorCode>(
  'isValidAssetNotes',
  getAssetNotesError,
);

/**
 * Asset location object `{ latitude, longitude }`: required finite numbers
 * inside the Saudi Arabia boundary polygon.
 * Emits `LOCATION_REQUIRED` or `LOCATION_OUTSIDE_KSA`.
 */
export const IsValidAssetLocation =
  createValidationDecorator<LocationValidationErrorCode>(
    'isValidAssetLocation',
    getAssetLocationError,
  );

/**
 * One photo file: `.jpg`/`.jpeg`/`.png`, matching JPEG/PNG magic bytes, and
 * at most 5,242,880 bytes. A missing file emits `PHOTO_REQUIRED`; use
 * `@IsOptional()` where the photo is optional.
 * Emits `PHOTO_REQUIRED`, `PHOTO_TOO_LARGE`, or `PHOTO_TYPE_INVALID`.
 */
export const IsValidAssetPhoto =
  createValidationDecorator<PhotoFileValidationErrorCode>(
    'isValidAssetPhoto',
    (value) => validatePhotoFile(value),
  );

/**
 * A Multer-style file list for the optional asset photo: zero or one file,
 * identified by extension and magic bytes, at most 5,242,880 bytes.
 * Emits `PHOTO_TOO_LARGE`, `PHOTO_TYPE_INVALID`, or `PHOTO_COUNT_INVALID`.
 */
export const IsValidAssetPhotoUpload =
  createValidationDecorator<PhotoValidationErrorCode>(
    'isValidAssetPhotoUpload',
    (value) => validatePhotoUpload(value, { required: false }),
  );

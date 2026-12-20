import { isPointInsideKsa } from '../location/ksa-boundary';
import {
  ASSET_NAME_MAX_LENGTH,
  ASSET_NAME_MIN_LENGTH,
  ASSET_NOTES_MAX_LENGTH,
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_NAME_AR_MAX_LENGTH,
  CATEGORY_NAME_AR_MIN_LENGTH,
  CATEGORY_NAME_EN_MAX_LENGTH,
  CATEGORY_NAME_EN_MIN_LENGTH,
  FULL_NAME_MAX_LENGTH,
  FULL_NAME_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_PRINTABLE_PATTERN,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  USERNAME_PATTERN,
  type LocationValidationErrorCode,
  type ValidationErrorCode,
} from './limits';

/** Counts Unicode code points rather than UTF-16 code units (TDR-022). */
export function countCodePoints(value: string): number {
  return Array.from(value).length;
}

function isMissingText(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')
  );
}

function getTrimmedRequiredTextError(
  value: unknown,
  requiredCode: ValidationErrorCode,
  lengthCode: ValidationErrorCode,
  minLength: number,
  maxLength: number,
): ValidationErrorCode | null {
  if (isMissingText(value)) {
    return requiredCode;
  }

  if (typeof value !== 'string') {
    return lengthCode;
  }

  const length = countCodePoints(value.trim());
  if (length < minLength || length > maxLength) {
    return lengthCode;
  }

  return null;
}

/**
 * Username is required, trimmed, 3-50 code points, and restricted to the
 * approved ASCII allowlist (`A-Z a-z 0-9 . _ -`) with no whitespace.
 */
export function getUsernameError(value: unknown): ValidationErrorCode | null {
  if (isMissingText(value)) {
    return 'USERNAME_REQUIRED';
  }

  if (typeof value !== 'string') {
    return 'USERNAME_CHARACTERS';
  }

  const trimmed = value.trim();
  if (!USERNAME_PATTERN.test(trimmed)) {
    return 'USERNAME_CHARACTERS';
  }

  const length = countCodePoints(trimmed);
  if (length < USERNAME_MIN_LENGTH || length > USERNAME_MAX_LENGTH) {
    return 'USERNAME_LENGTH';
  }

  return null;
}

/** Full name is required, trimmed, and 1-100 Unicode code points. */
export function getFullNameError(value: unknown): ValidationErrorCode | null {
  return getTrimmedRequiredTextError(
    value,
    'FULL_NAME_REQUIRED',
    'FULL_NAME_LENGTH',
    FULL_NAME_MIN_LENGTH,
    FULL_NAME_MAX_LENGTH,
  );
}

/** Password is required, 8-128 printable code points, never trimmed. */
export function getPasswordError(value: unknown): ValidationErrorCode | null {
  if (isMissingText(value)) {
    return 'PASSWORD_REQUIRED';
  }

  if (typeof value !== 'string') {
    return 'PASSWORD_CHARACTERS';
  }

  const length = countCodePoints(value);
  if (length < PASSWORD_MIN_LENGTH || length > PASSWORD_MAX_LENGTH) {
    return 'PASSWORD_LENGTH';
  }

  if (!PASSWORD_PRINTABLE_PATTERN.test(value)) {
    return 'PASSWORD_CHARACTERS';
  }

  return null;
}

/** Arabic category name is required, trimmed, and 1-100 code points. */
export function getCategoryNameArError(
  value: unknown,
): ValidationErrorCode | null {
  return getTrimmedRequiredTextError(
    value,
    'CATEGORY_NAME_AR_REQUIRED',
    'CATEGORY_NAME_AR_LENGTH',
    CATEGORY_NAME_AR_MIN_LENGTH,
    CATEGORY_NAME_AR_MAX_LENGTH,
  );
}

/** English category name is required, trimmed, and 1-100 code points. */
export function getCategoryNameEnError(
  value: unknown,
): ValidationErrorCode | null {
  return getTrimmedRequiredTextError(
    value,
    'CATEGORY_NAME_EN_REQUIRED',
    'CATEGORY_NAME_EN_LENGTH',
    CATEGORY_NAME_EN_MIN_LENGTH,
    CATEGORY_NAME_EN_MAX_LENGTH,
  );
}

/**
 * Category description is optional, trimmed, and at most 500 code points.
 * Empty or whitespace-only descriptions pass validation and become null in
 * the owning DTO/service.
 */
export function getCategoryDescriptionError(
  value: unknown,
): ValidationErrorCode | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    return 'CATEGORY_DESCRIPTION_LENGTH';
  }

  if (countCodePoints(value.trim()) > CATEGORY_DESCRIPTION_MAX_LENGTH) {
    return 'CATEGORY_DESCRIPTION_LENGTH';
  }

  return null;
}

/** Asset name is required, trimmed, and 1-100 code points. */
export function getAssetNameError(value: unknown): ValidationErrorCode | null {
  return getTrimmedRequiredTextError(
    value,
    'ASSET_NAME_REQUIRED',
    'ASSET_NAME_LENGTH',
    ASSET_NAME_MIN_LENGTH,
    ASSET_NAME_MAX_LENGTH,
  );
}

/**
 * Asset notes are optional and at most 1,000 code points. The exact user text
 * (including line breaks) is counted without trimming or truncation.
 */
export function getAssetNotesError(value: unknown): ValidationErrorCode | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    return 'ASSET_NOTES_LENGTH';
  }

  if (countCodePoints(value) > ASSET_NOTES_MAX_LENGTH) {
    return 'ASSET_NOTES_LENGTH';
  }

  return null;
}

function isMissingLocationPart(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '')
  );
}

/**
 * Asset location is required and must contain finite latitude and longitude
 * numbers inside the Saudi Arabia boundary polygon.
 */
export function getAssetLocationError(
  value: unknown,
): LocationValidationErrorCode | null {
  if (value === undefined || value === null || typeof value !== 'object') {
    return 'LOCATION_REQUIRED';
  }

  const { latitude, longitude } = value as {
    latitude?: unknown;
    longitude?: unknown;
  };

  if (isMissingLocationPart(latitude) || isMissingLocationPart(longitude)) {
    return 'LOCATION_REQUIRED';
  }

  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return 'LOCATION_OUTSIDE_KSA';
  }

  if (!isPointInsideKsa(latitude, longitude)) {
    return 'LOCATION_OUTSIDE_KSA';
  }

  return null;
}

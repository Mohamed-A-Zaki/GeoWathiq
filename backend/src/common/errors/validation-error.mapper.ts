import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import type { ApiErrorDetail } from './api-error';

const SCREAMING_SNAKE_CODE = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/;

const SUFFIX_BY_CONSTRAINT: Record<string, string> = {
  isDefined: 'REQUIRED',
  isNotEmpty: 'REQUIRED',
  isNotBlank: 'REQUIRED',
  notEmpty: 'REQUIRED',
  minLength: 'LENGTH',
  maxLength: 'LENGTH',
  length: 'LENGTH',
  isLength: 'LENGTH',
  isString: 'INVALID',
  isNumber: 'INVALID',
  isInt: 'INVALID',
  isBoolean: 'INVALID',
  isEnum: 'INVALID',
  isIn: 'INVALID',
  isUuid: 'INVALID',
  isArray: 'INVALID',
  matches: 'INVALID',
  isDateString: 'INVALID',
};

function toScreamingSnake(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}

function humanizeCode(code: string): string {
  const words = code.toLowerCase().split('_').filter(Boolean);
  if (words.length === 0) {
    return 'Invalid value';
  }

  return words[0].charAt(0).toUpperCase() + words.slice(1).join(' ');
}

function codeFromContext(context: unknown): string | null {
  if (typeof context === 'string' && SCREAMING_SNAKE_CODE.test(context)) {
    return context;
  }

  if (
    context !== null &&
    typeof context === 'object' &&
    typeof (context as { code?: unknown }).code === 'string'
  ) {
    const code = (context as { code: string }).code;
    if (SCREAMING_SNAKE_CODE.test(code)) {
      return code;
    }
  }

  return null;
}

function fieldPrefix(fieldPath: string): string {
  const prefix = toScreamingSnake(fieldPath);
  return prefix === '' ? 'FIELD' : prefix;
}

function deriveCode(fieldPath: string, constraintKey: string): string {
  if (constraintKey === 'whitelistValidation') {
    return 'UNKNOWN_FIELD';
  }

  const suffix = SUFFIX_BY_CONSTRAINT[constraintKey];
  if (suffix) {
    return `${fieldPrefix(fieldPath)}_${suffix}`;
  }

  return `${fieldPrefix(fieldPath)}_${toScreamingSnake(constraintKey) || 'INVALID'}`;
}

function collectDetails(
  error: ValidationError,
  parentPath: string,
  details: ApiErrorDetail[],
): void {
  const fieldPath = parentPath
    ? `${parentPath}.${error.property}`
    : error.property;

  if (error.constraints) {
    for (const [constraintKey, constraintMessage] of Object.entries(
      error.constraints,
    )) {
      const contexts = (error as { contexts?: Record<string, unknown> })
        .contexts;
      const context = contexts?.[constraintKey];
      let code = codeFromContext(context);
      const messageIsCode = SCREAMING_SNAKE_CODE.test(constraintMessage);

      if (!code && messageIsCode) {
        code = constraintMessage;
      }

      if (!code) {
        code = deriveCode(fieldPath, constraintKey);
      }

      details.push({
        field: fieldPath,
        code,
        message: messageIsCode
          ? humanizeCode(constraintMessage)
          : constraintMessage,
      });
    }
  }

  for (const child of error.children ?? []) {
    collectDetails(child, fieldPath, details);
  }
}

/**
 * Maps class-validator failures to field-level `{ field, code, message }`
 * entries. Custom validators can supply an explicit SCREAMING_SNAKE code via
 * the constraint context (`{ code: 'USERNAME_LENGTH' }`).
 */
export function mapValidationErrors(
  errors: ValidationError[],
): ApiErrorDetail[] {
  const details: ApiErrorDetail[] = [];

  for (const error of errors) {
    collectDetails(error, '', details);
  }

  return details;
}

/** ValidationPipe exception factory emitting the approved error envelope. */
export function validationExceptionFactory(
  errors: ValidationError[],
): BadRequestException {
  return new BadRequestException({
    code: 'VALIDATION_FAILED',
    message: 'Validation failed',
    details: mapValidationErrors(errors),
  });
}

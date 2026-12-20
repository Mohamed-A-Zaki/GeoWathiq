import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsUUID,
  Validate,
  ValidateIf,
  ValidationArguments,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
  registerDecorator,
} from 'class-validator';
import { isPointInsideKsa } from '../../../common/location/ksa-boundary';

const COORDINATE_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function parseCoordinate(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!COORDINATE_PATTERN.test(trimmed)) {
      return Number.NaN;
    }

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
  }

  return Number.NaN;
}

function coordinateError(
  value: unknown,
  requiredCode: string,
  invalidCode: string,
): string | null {
  if (value === undefined) {
    return requiredCode;
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return invalidCode;
  }

  return null;
}

function IsValidCoordinate(
  requiredCode: string,
  invalidCode: string,
): PropertyDecorator {
  return (object: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'isValidNearbyCoordinate',
      target: object.constructor,
      propertyName: propertyName.toString(),
      validator: {
        validate(value: unknown): boolean {
          return coordinateError(value, requiredCode, invalidCode) === null;
        },
        defaultMessage(args?: ValidationArguments): string {
          return (
            coordinateError(args?.value, requiredCode, invalidCode) ??
            invalidCode
          );
        },
      },
    });
  };
}

@ValidatorConstraint({ name: 'isNearbyLocationInsideKsa', async: false })
class IsNearbyLocationInsideKsaConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    const query = args.object as { latitude?: unknown; longitude?: unknown };
    if (
      typeof query.latitude !== 'number' ||
      !Number.isFinite(query.latitude) ||
      typeof query.longitude !== 'number' ||
      !Number.isFinite(query.longitude)
    ) {
      return true;
    }

    return isPointInsideKsa(query.latitude, query.longitude);
  }

  defaultMessage(): string {
    return 'LOCATION_OUTSIDE_KSA';
  }
}

/**
 * Query for `GET /api/v1/assets/nearby` (PRD-034, TECH-SPEC-FEAT-002).
 * Latitude and longitude are parsed from query strings into finite numbers
 * inside the Saudi Arabia boundary; no client-supplied radius exists.
 */
export class NearbyQueryDto {
  @ApiProperty({
    example: 24.7136,
    type: Number,
    description: 'Latitude in WGS 84, inside the Saudi Arabia boundary',
  })
  @Transform(({ value }): unknown => parseCoordinate(value))
  @IsValidCoordinate('LATITUDE_REQUIRED', 'LATITUDE_INVALID')
  @Validate(IsNearbyLocationInsideKsaConstraint)
  latitude: number;

  @ApiProperty({
    example: 46.6753,
    type: Number,
    description: 'Longitude in WGS 84, inside the Saudi Arabia boundary',
  })
  @Transform(({ value }): unknown => parseCoordinate(value))
  @IsValidCoordinate('LONGITUDE_REQUIRED', 'LONGITUDE_INVALID')
  longitude: number;

  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000301',
    description: 'Category id whose non-deleted assets are checked',
  })
  @IsUUID('all', { message: 'CATEGORY_ID_INVALID' })
  categoryId: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000401',
    description: 'Asset being edited, excluded from its own nearby warning',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID('all', { message: 'EXCLUDE_ASSET_ID_INVALID' })
  excludeAssetId?: string;
}

/** One same-category asset within 10 metres of the queried point. */
export class NearbyAssetDto {
  @ApiProperty({
    format: 'uuid',
    example: '0192f0c4-0000-7000-8000-000000000401',
  })
  id: string;

  @ApiProperty({ example: 'AST-000001' })
  assetNumber: string;

  @ApiProperty({ example: 'Light pole - King Fahd Road' })
  name: string;

  @ApiProperty({
    example: 4.25,
    description: 'Distance in metres from the queried point',
  })
  distanceMeters: number;
}

/** Response shape for `GET /api/v1/assets/nearby`. */
export class NearbyAssetsResponseDto {
  @ApiProperty({ type: [NearbyAssetDto] })
  items: NearbyAssetDto[];
}

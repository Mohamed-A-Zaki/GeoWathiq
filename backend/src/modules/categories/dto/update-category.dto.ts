import { ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateIf } from 'class-validator';
import {
  IsValidCategoryDescription,
  IsValidCategoryNameAr,
  IsValidCategoryNameEn,
} from '../../../common/validation';

/**
 * Category edit payload (PRD-016, TDR-022). At least one of `nameAr`,
 * `nameEn`, or `description` must be provided; `description: null` clears the
 * description while omitted properties remain unchanged.
 */
export class UpdateCategoryDto {
  @ApiPropertyOptional({
    example: 'أعمدة الإنارة',
    description: 'Arabic name (trimmed, 1-100 code points, unique)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidCategoryNameAr()
  nameAr?: string;

  @ApiPropertyOptional({
    example: 'Light poles',
    description:
      'English name (trimmed, 1-100 code points, unique case-insensitively)',
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidCategoryNameEn()
  nameEn?: string;

  @ApiPropertyOptional({
    example: 'Lighting poles across the city',
    description:
      'Optional description (trimmed, at most 500 code points; null, empty, or whitespace clears it)',
    maxLength: 500,
    nullable: true,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsValidCategoryDescription()
  description?: string | null;
}

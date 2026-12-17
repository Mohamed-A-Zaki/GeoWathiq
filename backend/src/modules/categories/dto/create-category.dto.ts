import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateIf } from 'class-validator';
import {
  IsValidCategoryDescription,
  IsValidCategoryNameAr,
  IsValidCategoryNameEn,
} from '../../../common/validation';

/** Category creation payload (PRD-016, TDR-022). */
export class CreateCategoryDto {
  @ApiProperty({
    example: 'أعمدة الإنارة',
    description:
      'Arabic name (trimmed, 1-100 code points, unique among Arabic names)',
  })
  @IsValidCategoryNameAr()
  nameAr: string;

  @ApiProperty({
    example: 'Light poles',
    description:
      'English name (trimmed, 1-100 code points, unique case-insensitively among English names)',
  })
  @IsValidCategoryNameEn()
  nameEn: string;

  @ApiPropertyOptional({
    example: 'Lighting poles across the city',
    description:
      'Optional description (trimmed, at most 500 code points; empty or whitespace becomes null)',
    maxLength: 500,
    nullable: true,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsValidCategoryDescription()
  description?: string | null;
}

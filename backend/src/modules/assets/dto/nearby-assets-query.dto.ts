import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';

/**
 * The query for the 50 m nearby check (PRD-034, TASK-024): the chosen point and
 * an optional asset to leave out of the result (the asset being edited).
 */
export class NearbyAssetsQueryDto {
  @ApiProperty({ example: 24.7136, minimum: -90, maximum: 90 })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat: number;

  @ApiProperty({ example: 46.6753, minimum: -180, maximum: 180 })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  lng: number;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'An asset id to omit, such as the asset being edited',
  })
  @IsOptional()
  @IsUUID()
  excludeId?: string;
}

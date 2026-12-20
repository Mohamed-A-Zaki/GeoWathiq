import { ApiProperty } from '@nestjs/swagger';

/** Asset location payload and response shape (PRD-021, PRD-033). */
export class AssetLocationDto {
  @ApiProperty({
    example: 24.7136,
    description: 'Latitude in WGS 84, inside the Saudi Arabia boundary',
  })
  latitude: number;

  @ApiProperty({
    example: 46.6753,
    description: 'Longitude in WGS 84, inside the Saudi Arabia boundary',
  })
  longitude: number;
}

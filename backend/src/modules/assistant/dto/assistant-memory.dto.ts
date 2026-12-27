import { ApiProperty } from '@nestjs/swagger';

/** Owner-scoped assistant memory summary returned by the memory endpoints. */
export class AssistantMemoryResponseDto {
  @ApiProperty({
    example: 'Prefers concise replies and categories named by asset type.',
    description:
      'Readable summary of what the assistant remembers for the signed-in user; empty when there is no stored memory.',
  })
  summary: string;

  @ApiProperty({
    format: 'date-time',
    nullable: true,
    type: String,
    example: '2026-12-24T08:00:00.000Z',
    description:
      'When the memory summary was last written, or null when no memory is stored.',
  })
  updatedAt: string | null;
}

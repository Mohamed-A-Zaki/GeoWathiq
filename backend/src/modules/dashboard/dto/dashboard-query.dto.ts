import { PickType } from '@nestjs/swagger';
import { AssetFilterQueryDto } from '../../assets/assets.service';

export class DashboardQueryDto extends PickType(AssetFilterQueryDto, [
  'categoryId',
  'status',
  'from',
  'to',
] as const) {}

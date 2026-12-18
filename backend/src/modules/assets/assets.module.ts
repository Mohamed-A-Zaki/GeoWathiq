import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { StorageModule } from '../storage/storage.module';
import { AssetsProximityController } from './assets-proximity.controller';
import { AssetsProximityService } from './assets-proximity.service';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { AssetsProximityRepository } from './data-access/proximity/nearby-assets.query';

@Module({
  imports: [CategoriesModule, StorageModule],
  controllers: [AssetsProximityController, AssetsController],
  providers: [AssetsService, AssetsProximityService, AssetsProximityRepository],
  exports: [AssetsService],
})
export class AssetsModule {}

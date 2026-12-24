import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { StorageModule } from '../storage/storage.module';
import { AssetsProximityController } from './assets-proximity.controller';
import { AssetsProximityService } from './assets-proximity.service';
import { AssetsSearchController } from './assets-search.controller';
import { AssetsSearchService } from './assets-search.service';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { AssetsProximityRepository } from './data-access/proximity/nearby-assets.query';
import { AssetsSearchRepository } from './data-access/search/asset-search.query';

@Module({
  imports: [CategoriesModule, StorageModule],
  controllers: [
    AssetsSearchController,
    AssetsProximityController,
    AssetsController,
  ],
  providers: [
    AssetsService,
    AssetsSearchService,
    AssetsProximityService,
    AssetsProximityRepository,
    AssetsSearchRepository,
  ],
  exports: [AssetsService, AssetsSearchService],
})
export class AssetsModule {}

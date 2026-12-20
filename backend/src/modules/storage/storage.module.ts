import { Module } from '@nestjs/common';
import { LocalDiskStorageAdapter } from './local-disk-storage.adapter';
import { PhotoValidator } from './photo-validator.service';
import { PhotosController } from './photos.controller';
import { STORAGE_SERVICE } from './storage.service';

@Module({
  controllers: [PhotosController],
  providers: [
    PhotoValidator,
    LocalDiskStorageAdapter,
    { provide: STORAGE_SERVICE, useExisting: LocalDiskStorageAdapter },
  ],
  exports: [STORAGE_SERVICE, PhotoValidator],
})
export class StorageModule {}

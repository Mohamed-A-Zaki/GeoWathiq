import 'reflect-metadata';

import { IsOptional, validate } from 'class-validator';
import { mapValidationErrors } from '../errors/validation-error.mapper';
import {
  IsValidAssetLocation,
  IsValidAssetName,
  IsValidAssetNotes,
  IsValidAssetPhoto,
  IsValidAssetPhotoUpload,
  IsValidCategoryDescription,
  IsValidCategoryNameAr,
  IsValidCategoryNameEn,
  IsValidFullName,
  IsValidPassword,
  IsValidUsername,
} from './index';

class AccountDto {
  @IsValidUsername()
  username!: string;

  @IsValidFullName()
  name!: string;

  @IsValidPassword()
  password!: string;
}

class CategoryDto {
  @IsValidCategoryNameAr()
  nameAr!: string;

  @IsValidCategoryNameEn()
  nameEn!: string;

  @IsValidCategoryDescription()
  description?: string;
}

class AssetDto {
  @IsValidAssetName()
  name!: string;

  @IsValidAssetNotes()
  notes?: string;

  @IsValidAssetLocation()
  location!: { latitude: number; longitude: number };
}

class PhotoDto {
  @IsOptional()
  @IsValidAssetPhoto()
  photo?: { originalname: string; size: number; buffer: Uint8Array };

  @IsOptional()
  @IsValidAssetPhotoUpload()
  files?: unknown[];
}

const JPEG = new Uint8Array([0xff, 0xd8, 0xff]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function codesFor<T extends object>(
  dtoClass: new () => T,
  plain: Record<string, unknown>,
): Promise<Array<{ field: string; code: string }>> {
  const instance = Object.assign(new dtoClass(), plain);
  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  return mapValidationErrors(errors).map(({ field, code }) => ({
    field,
    code,
  }));
}

describe('shared validation decorators', () => {
  it('emits required codes for missing or whitespace-only values', async () => {
    await expect(codesFor(AccountDto, {})).resolves.toEqual([
      { field: 'username', code: 'USERNAME_REQUIRED' },
      { field: 'name', code: 'FULL_NAME_REQUIRED' },
      { field: 'password', code: 'PASSWORD_REQUIRED' },
    ]);

    await expect(
      codesFor(AccountDto, {
        username: '   ',
        name: '\t',
        password: '        ',
      }),
    ).resolves.toEqual([
      { field: 'username', code: 'USERNAME_REQUIRED' },
      { field: 'name', code: 'FULL_NAME_REQUIRED' },
      { field: 'password', code: 'PASSWORD_REQUIRED' },
    ]);
  });

  it('emits field-specific length and character codes', async () => {
    await expect(
      codesFor(AccountDto, {
        username: 'ab',
        name: 'ن'.repeat(101),
        password: 'short',
      }),
    ).resolves.toEqual([
      { field: 'username', code: 'USERNAME_LENGTH' },
      { field: 'name', code: 'FULL_NAME_LENGTH' },
      { field: 'password', code: 'PASSWORD_LENGTH' },
    ]);

    await expect(
      codesFor(AccountDto, {
        username: 'user name',
        name: 'Valid Name',
        password: 'Abcd1!\tA',
      }),
    ).resolves.toEqual([
      { field: 'username', code: 'USERNAME_CHARACTERS' },
      { field: 'password', code: 'PASSWORD_CHARACTERS' },
    ]);
  });

  it('passes valid account values including mixed-case spaced passwords and trimmed names', async () => {
    await expect(
      codesFor(AccountDto, {
        username: '  Ali_01  ',
        name: '  علي أحمد  ',
        password: '  AbCd1!  ',
      }),
    ).resolves.toEqual([]);
  });

  it('emits language-specific category codes and allows empty descriptions', async () => {
    await expect(codesFor(CategoryDto, {})).resolves.toEqual([
      { field: 'nameAr', code: 'CATEGORY_NAME_AR_REQUIRED' },
      { field: 'nameEn', code: 'CATEGORY_NAME_EN_REQUIRED' },
    ]);

    await expect(
      codesFor(CategoryDto, {
        nameAr: 'ف'.repeat(101),
        nameEn: 'b'.repeat(101),
        description: 'd'.repeat(501),
      }),
    ).resolves.toEqual([
      { field: 'nameAr', code: 'CATEGORY_NAME_AR_LENGTH' },
      { field: 'nameEn', code: 'CATEGORY_NAME_EN_LENGTH' },
      { field: 'description', code: 'CATEGORY_DESCRIPTION_LENGTH' },
    ]);

    await expect(
      codesFor(CategoryDto, {
        nameAr: 'طرق',
        nameEn: 'Roads',
        description: '   ',
      }),
    ).resolves.toEqual([]);

    await expect(
      codesFor(CategoryDto, {
        nameAr: 'طرق',
        nameEn: 'Roads',
        description: ' '.repeat(10),
      }),
    ).resolves.toEqual([]);
  });

  it('emits asset field, notes, and location codes', async () => {
    await expect(codesFor(AssetDto, {})).resolves.toEqual([
      { field: 'name', code: 'ASSET_NAME_REQUIRED' },
      { field: 'location', code: 'LOCATION_REQUIRED' },
    ]);

    await expect(
      codesFor(AssetDto, {
        name: 'اسم',
        notes: 'ملاحظة\nسطر ثاني',
        location: { latitude: 24.7136, longitude: 46.6753 },
      }),
    ).resolves.toEqual([]);

    await expect(
      codesFor(AssetDto, {
        name: 'a'.repeat(101),
        notes: 'n'.repeat(1_001),
        location: { latitude: 25.2854, longitude: 51.531 },
      }),
    ).resolves.toEqual([
      { field: 'name', code: 'ASSET_NAME_LENGTH' },
      { field: 'notes', code: 'ASSET_NOTES_LENGTH' },
      { field: 'location', code: 'LOCATION_OUTSIDE_KSA' },
    ]);
  });

  it('emits photo size, type, and count codes', async () => {
    await expect(
      codesFor(PhotoDto, {
        photo: { originalname: 'photo.jpg', size: 5_242_881, buffer: JPEG },
      }),
    ).resolves.toEqual([{ field: 'photo', code: 'PHOTO_TOO_LARGE' }]);

    await expect(
      codesFor(PhotoDto, {
        photo: { originalname: 'photo.jpg', size: 100, buffer: PNG },
      }),
    ).resolves.toEqual([{ field: 'photo', code: 'PHOTO_TYPE_INVALID' }]);

    await expect(
      codesFor(PhotoDto, {
        photo: { originalname: 'photo.png', size: 100, buffer: PNG },
        files: [
          { originalname: 'a.jpg', size: 100, buffer: JPEG },
          { originalname: 'b.jpg', size: 100, buffer: JPEG },
        ],
      }),
    ).resolves.toEqual([{ field: 'files', code: 'PHOTO_COUNT_INVALID' }]);

    await expect(
      codesFor(PhotoDto, {
        photo: { originalname: 'photo.jpg', size: 100, buffer: JPEG },
        files: [{ originalname: 'photo.png', size: 100, buffer: PNG }],
      }),
    ).resolves.toEqual([]);
  });
});

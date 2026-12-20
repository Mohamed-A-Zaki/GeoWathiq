import 'reflect-metadata';

import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { validate } from 'class-validator';
import {
  mapValidationErrors,
  validationExceptionFactory,
} from '../../src/common/errors/validation-error.mapper';
import {
  IsValidAssetLocation,
  IsValidAssetPhoto,
  IsValidPassword,
  IsValidUsername,
} from '../../src/common/validation';

class SignInDto {
  @IsValidUsername()
  username!: string;

  @IsValidPassword()
  password!: string;
}

class PhotoAssetDto {
  @IsValidAssetLocation()
  location!: { latitude: number; longitude: number };

  @IsValidAssetPhoto()
  photo!: { originalname: string; size: number; buffer: Uint8Array };
}

interface ErrorDetailBody {
  field: string;
  code: string;
  message: string;
}

interface ErrorEnvelopeBody {
  code: string;
  message: string;
  details: ErrorDetailBody[];
}

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

async function validateBody(
  pipe: ValidationPipe,
  value: object,
  metatype: new () => object,
): Promise<unknown> {
  try {
    return (await pipe.transform(value, {
      type: 'body',
      metatype,
    })) as unknown;
  } catch (error: unknown) {
    return error;
  }
}

function responseFrom(failure: unknown): ErrorEnvelopeBody {
  expect(failure).toBeInstanceOf(BadRequestException);
  return (failure as BadRequestException).getResponse() as ErrorEnvelopeBody;
}

describe('validation error contract', () => {
  it('maps class-validator failures to the approved field-level envelope', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    });

    const failure = await validateBody(
      pipe,
      { username: 'ab', password: 'short' },
      SignInDto,
    );
    const response = responseFrom(failure);

    expect(response.code).toBe('VALIDATION_FAILED');
    expect(response.message).toBe('Validation failed');
    expect(
      response.details.map(({ field, code }) => ({ field, code })),
    ).toEqual([
      { field: 'username', code: 'USERNAME_LENGTH' },
      { field: 'password', code: 'PASSWORD_LENGTH' },
    ]);
    expect(
      response.details.every(
        ({ message }) => typeof message === 'string' && message.length > 0,
      ),
    ).toBe(true);
  });

  it('never echoes a rejected password and reports location and photo codes through the mapper', async () => {
    const secret = 'secret';
    const signInErrors = await validate(
      Object.assign(new SignInDto(), {
        username: 'valid_user',
        password: secret,
      }),
    );

    expect(JSON.stringify(mapValidationErrors(signInErrors))).not.toContain(
      secret,
    );
    expect(
      mapValidationErrors(signInErrors).map(({ field, code }) => ({
        field,
        code,
      })),
    ).toEqual([{ field: 'password', code: 'PASSWORD_LENGTH' }]);

    const photoErrors = await validate(
      Object.assign(new PhotoAssetDto(), {
        location: { latitude: 25.2854, longitude: 51.531 },
        photo: { originalname: 'photo.jpg', size: 5_242_881, buffer: JPEG },
      }),
    );

    expect(
      mapValidationErrors(photoErrors).map(({ field, code }) => ({
        field,
        code,
      })),
    ).toEqual([
      { field: 'location', code: 'LOCATION_OUTSIDE_KSA' },
      { field: 'photo', code: 'PHOTO_TOO_LARGE' },
    ]);
  });

  it('rejects unknown fields with the mapper fallback code', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    });

    const failure = await validateBody(
      pipe,
      {
        username: 'valid_user',
        password: 'Abcdef1!',
        mustChangePassword: false,
      },
      SignInDto,
    );
    const response = responseFrom(failure);

    expect(
      response.details.map(({ field, code }) => ({ field, code })),
    ).toEqual([{ field: 'mustChangePassword', code: 'UNKNOWN_FIELD' }]);
  });
});

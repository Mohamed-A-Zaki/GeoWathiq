import {
  ASSET_NOTES_MAX_LENGTH,
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  countCodePoints,
  getAssetLocationError,
  getAssetNameError,
  getAssetNotesError,
  getCategoryDescriptionError,
  getCategoryNameArError,
  getCategoryNameEnError,
  getFullNameError,
  getPasswordError,
  getUsernameError,
} from './index';

describe('shared validation rules (TDR-022)', () => {
  it('counts Unicode code points rather than UTF-16 code units', () => {
    expect(countCodePoints('abc')).toBe(3);
    expect(countCodePoints('محمد')).toBe(4);
    expect(countCodePoints('😀')).toBe(1);
    expect('😀'.length).toBe(2);
  });

  describe('username', () => {
    it.each([undefined, null, '', '   ', '\t\n'])(
      'returns USERNAME_REQUIRED for %p',
      (value) => {
        expect(getUsernameError(value)).toBe('USERNAME_REQUIRED');
      },
    );

    it('accepts the 3 and 50 character boundaries and allowed ASCII characters', () => {
      expect(getUsernameError('abc')).toBeNull();
      expect(getUsernameError('A.b_c-9')).toBeNull();
      expect(getUsernameError('a'.repeat(50))).toBeNull();
      expect(getUsernameError('  abc  ')).toBeNull();
      expect(getUsernameError('  ' + 'a'.repeat(50) + '  ')).toBeNull();
    });

    it('returns USERNAME_LENGTH below 3 and above 50 trimmed characters', () => {
      expect(getUsernameError('ab')).toBe('USERNAME_LENGTH');
      expect(getUsernameError('  ab  ')).toBe('USERNAME_LENGTH');
      expect(getUsernameError('a'.repeat(51))).toBe('USERNAME_LENGTH');
    });

    it.each(['ab cd', 'abc def', 'مستخدم', 'user@name', 'user+name', 'üser'])(
      'returns USERNAME_CHARACTERS for %p',
      (value) => {
        expect(getUsernameError(value)).toBe('USERNAME_CHARACTERS');
      },
    );
  });

  describe('full name', () => {
    it.each([undefined, null, '', '   '])(
      'returns FULL_NAME_REQUIRED for %p',
      (value) => {
        expect(getFullNameError(value)).toBe('FULL_NAME_REQUIRED');
      },
    );

    it('accepts 1 and 100 code points including multi-byte Arabic and emoji', () => {
      expect(getFullNameError('م')).toBeNull();
      expect(getFullNameError('  محمد  ')).toBeNull();
      expect(getFullNameError('ن'.repeat(100))).toBeNull();
      expect(getFullNameError('😀'.repeat(100))).toBeNull();
    });

    it('returns FULL_NAME_LENGTH above 100 code points', () => {
      expect(getFullNameError('a'.repeat(101))).toBe('FULL_NAME_LENGTH');
      expect(getFullNameError('ن'.repeat(101))).toBe('FULL_NAME_LENGTH');
      expect(getFullNameError('😀'.repeat(101))).toBe('FULL_NAME_LENGTH');
    });
  });

  describe('password', () => {
    it.each([undefined, null, '', '        ', '\t\t\t\t\t\t\t\t'])(
      'returns PASSWORD_REQUIRED for missing or whitespace-only %p',
      (value) => {
        expect(getPasswordError(value)).toBe('PASSWORD_REQUIRED');
      },
    );

    it('accepts 8 and 128 printable characters and preserves leading/trailing spaces', () => {
      expect(getPasswordError('Abcdef1!')).toBeNull();
      expect(getPasswordError('  Abcd1!  ')).toBeNull();
      expect(getPasswordError('a'.repeat(128))).toBeNull();
      expect(getPasswordError('كلمةمرور')).toBeNull();
      expect(getPasswordError('😀'.repeat(8))).toBeNull();
    });

    it('returns PASSWORD_LENGTH at 7 and 129 code points without trimming', () => {
      expect(getPasswordError('a'.repeat(7))).toBe('PASSWORD_LENGTH');
      expect(getPasswordError('a'.repeat(129))).toBe('PASSWORD_LENGTH');
      expect(getPasswordError(' ' + 'a'.repeat(128))).toBe('PASSWORD_LENGTH');
      expect(getPasswordError(' ' + 'a'.repeat(126) + ' ')).toBeNull();
    });

    it.each(['Abcd1!\tA', 'Abcd1!\nA', 'Abcd1!\u0000A', 'Abcd1!\u007fA'])(
      'returns PASSWORD_CHARACTERS for non-printable control characters in %p',
      (value) => {
        expect(getPasswordError(value)).toBe('PASSWORD_CHARACTERS');
      },
    );
  });

  describe('category names', () => {
    it('returns the language-specific required code for whitespace-only values', () => {
      expect(getCategoryNameArError('   ')).toBe('CATEGORY_NAME_AR_REQUIRED');
      expect(getCategoryNameEnError('   ')).toBe('CATEGORY_NAME_EN_REQUIRED');
      expect(getCategoryNameArError(undefined)).toBe(
        'CATEGORY_NAME_AR_REQUIRED',
      );
      expect(getCategoryNameEnError(null)).toBe('CATEGORY_NAME_EN_REQUIRED');
    });

    it('accepts 1 and 100 code points and rejects 101 with the language code', () => {
      expect(getCategoryNameArError('أ')).toBeNull();
      expect(getCategoryNameEnError('A')).toBeNull();
      expect(getCategoryNameArError('ف'.repeat(100))).toBeNull();
      expect(getCategoryNameEnError('b'.repeat(100))).toBeNull();
      expect(getCategoryNameArError('ف'.repeat(101))).toBe(
        'CATEGORY_NAME_AR_LENGTH',
      );
      expect(getCategoryNameEnError('b'.repeat(101))).toBe(
        'CATEGORY_NAME_EN_LENGTH',
      );
    });
  });

  describe('category description', () => {
    it('allows missing, empty, and whitespace-only optional values', () => {
      expect(getCategoryDescriptionError(undefined)).toBeNull();
      expect(getCategoryDescriptionError(null)).toBeNull();
      expect(getCategoryDescriptionError('')).toBeNull();
      expect(getCategoryDescriptionError('   ')).toBeNull();
    });

    it('accepts 500 trimmed code points and rejects 501', () => {
      expect(
        getCategoryDescriptionError(
          'a'.repeat(CATEGORY_DESCRIPTION_MAX_LENGTH),
        ),
      ).toBeNull();
      expect(getCategoryDescriptionError('و'.repeat(500))).toBeNull();
      expect(
        getCategoryDescriptionError('  ' + 'a'.repeat(500) + '  '),
      ).toBeNull();
      expect(getCategoryDescriptionError('a'.repeat(501))).toBe(
        'CATEGORY_DESCRIPTION_LENGTH',
      );
      expect(getCategoryDescriptionError('و'.repeat(501))).toBe(
        'CATEGORY_DESCRIPTION_LENGTH',
      );
      expect(getCategoryDescriptionError(42)).toBe(
        'CATEGORY_DESCRIPTION_LENGTH',
      );
    });
  });

  describe('asset name', () => {
    it.each([undefined, null, '', '   '])(
      'returns ASSET_NAME_REQUIRED for %p',
      (value) => {
        expect(getAssetNameError(value)).toBe('ASSET_NAME_REQUIRED');
      },
    );

    it('accepts 1 and 100 code points and rejects 101', () => {
      expect(getAssetNameError('أ')).toBeNull();
      expect(getAssetNameError('  اسم  ')).toBeNull();
      expect(getAssetNameError('ن'.repeat(100))).toBeNull();
      expect(getAssetNameError('ن'.repeat(101))).toBe('ASSET_NAME_LENGTH');
    });
  });

  describe('asset notes', () => {
    it('allows missing and empty optional notes', () => {
      expect(getAssetNotesError(undefined)).toBeNull();
      expect(getAssetNotesError(null)).toBeNull();
      expect(getAssetNotesError('')).toBeNull();
    });

    it('counts exact text including line breaks without trimming', () => {
      expect(getAssetNotesError('سطر أول\nسطر ثاني')).toBeNull();
      expect(getAssetNotesError('a'.repeat(ASSET_NOTES_MAX_LENGTH))).toBeNull();
      expect(
        getAssetNotesError(' ' + 'a'.repeat(ASSET_NOTES_MAX_LENGTH - 2) + ' '),
      ).toBeNull();
      expect(getAssetNotesError('a'.repeat(ASSET_NOTES_MAX_LENGTH + 1))).toBe(
        'ASSET_NOTES_LENGTH',
      );
      expect(getAssetNotesError('😀'.repeat(1_000))).toBeNull();
      expect(getAssetNotesError('😀'.repeat(1_001))).toBe('ASSET_NOTES_LENGTH');
    });
  });

  describe('asset location', () => {
    it('returns LOCATION_REQUIRED for missing objects or coordinates', () => {
      expect(getAssetLocationError(undefined)).toBe('LOCATION_REQUIRED');
      expect(getAssetLocationError(null)).toBe('LOCATION_REQUIRED');
      expect(getAssetLocationError({})).toBe('LOCATION_REQUIRED');
      expect(getAssetLocationError({ latitude: 24.7136 })).toBe(
        'LOCATION_REQUIRED',
      );
      expect(getAssetLocationError({ latitude: ' ', longitude: 46.6753 })).toBe(
        'LOCATION_REQUIRED',
      );
    });

    it('accepts fixed inside-KSA sample points', () => {
      const inside: ReadonlyArray<readonly [number, number]> = [
        [24.7136, 46.6753], // Riyadh
        [21.4858, 39.1925], // Jeddah
        [26.4207, 50.0888], // Dammam
        [24.4686, 39.6142], // Medina
        [18.2164, 42.5053], // Abha
        [28.3835, 36.5662], // Tabuk
      ];

      for (const [latitude, longitude] of inside) {
        expect(getAssetLocationError({ latitude, longitude })).toBeNull();
      }
    });

    it('rejects points outside the polygon, non-finite, and non-number coordinates', () => {
      const outside: ReadonlyArray<readonly [number, number]> = [
        [25.2854, 51.531], // Doha
        [25.2048, 55.2708], // Dubai
        [29.3759, 47.9774], // Kuwait City
        [15.3694, 44.191], // Sanaa
        [33.5138, 36.2765], // Damascus
        [20.0, 38.0], // Red Sea
        [27.0, 51.5], // Gulf
        [31.0, 35.0], // outside bounding box north-west
      ];

      for (const [latitude, longitude] of outside) {
        expect(getAssetLocationError({ latitude, longitude })).toBe(
          'LOCATION_OUTSIDE_KSA',
        );
      }

      expect(
        getAssetLocationError({ latitude: Number.NaN, longitude: 46.6 }),
      ).toBe('LOCATION_OUTSIDE_KSA');
      expect(
        getAssetLocationError({
          latitude: Number.POSITIVE_INFINITY,
          longitude: 46.6,
        }),
      ).toBe('LOCATION_OUTSIDE_KSA');
      expect(
        getAssetLocationError({ latitude: '24.7', longitude: '46.6' }),
      ).toBe('LOCATION_OUTSIDE_KSA');
    });
  });
});

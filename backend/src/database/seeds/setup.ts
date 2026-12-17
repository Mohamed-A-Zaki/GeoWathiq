import 'reflect-metadata';
import { DataSource } from 'typeorm';
import {
  getFullNameError,
  getPasswordError,
  getUsernameError,
} from '../../common/validation/rules';
import type { AppConfig } from '../../config/configuration';
import { parseEnv } from '../../config/env.validation';
import { AssetCategory } from '../../modules/categories/entities/asset-category.entity';
import {
  AccountStatus,
  User,
  UserRole,
} from '../../modules/users/entities/user.entity';
import { AppDataSource } from '../data-source';
import {
  argon2ParametersFromConfig,
  hashPasswordWithArgon2id,
  sanitizeSeedError,
  SeedValidationError,
  type Argon2SeedParameters,
  type SeedValidationIssue,
} from './seed-shared';

/** The three initial manageable bilingual categories (DB-012, PRD-043). */
export const INITIAL_CATEGORIES = [
  { nameAr: 'أعمدة الإنارة', nameEn: 'Light poles' },
  { nameAr: 'الأشجار', nameEn: 'Trees' },
  { nameAr: 'اللوحات الإرشادية', nameEn: 'Guide signs' },
] as const satisfies ReadonlyArray<{ nameAr: string; nameEn: string }>;

export interface BootstrapCredentials {
  username: string;
  fullName: string;
  password: string;
}

export interface SetupSeedResult {
  adminCreated: boolean;
  adminSkipped: boolean;
  categoriesCreated: number;
  categoriesSkipped: number;
  accounts: number;
  categories: number;
}

export interface SetupSeedSummary extends SetupSeedResult {
  argon2id: Argon2SeedParameters;
}

/**
 * Reads and validates the setup seed variables with the shared TASK-008 rules.
 * Error messages contain only variable names and validation codes, never the
 * submitted password or other values.
 */
export function parseBootstrapCredentials(
  env: NodeJS.ProcessEnv = process.env,
): BootstrapCredentials {
  const usernameValue = env.BOOTSTRAP_ADMIN_USERNAME ?? '';
  const fullNameValue = env.BOOTSTRAP_ADMIN_FULL_NAME ?? '';
  const passwordValue = env.BOOTSTRAP_ADMIN_PASSWORD ?? '';
  const issues: SeedValidationIssue[] = [];

  const usernameError = getUsernameError(usernameValue);
  if (usernameError) {
    issues.push({ variable: 'BOOTSTRAP_ADMIN_USERNAME', code: usernameError });
  }

  const fullNameError = getFullNameError(fullNameValue);
  if (fullNameError) {
    issues.push({ variable: 'BOOTSTRAP_ADMIN_FULL_NAME', code: fullNameError });
  }

  const passwordError = getPasswordError(passwordValue);
  if (passwordError) {
    issues.push({ variable: 'BOOTSTRAP_ADMIN_PASSWORD', code: passwordError });
  }

  if (issues.length > 0) {
    throw new SeedValidationError('Invalid bootstrap credentials', issues);
  }

  return {
    username: usernameValue.trim(),
    fullName: fullNameValue.trim(),
    password: passwordValue,
  };
}

interface IdRow {
  id: string;
}

/**
 * Creates the first active System Admin only when no account matches
 * `lower(username)`, and each initial category only when neither its Arabic
 * nor English name is already present. Both lookups and inserts run in one
 * transaction, so a repeat run inserts nothing and a failure creates nothing.
 */
export async function seedSetup(
  dataSource: DataSource,
  credentials: BootstrapCredentials,
  config: AppConfig,
): Promise<SetupSeedResult> {
  return dataSource.transaction(async (manager) => {
    const existingUsers = await manager.query<IdRow[]>(
      `SELECT id FROM users WHERE lower(username) = lower($1) LIMIT 1`,
      [credentials.username],
    );
    const adminCreated = existingUsers.length === 0;

    if (adminCreated) {
      const passwordHash = await hashPasswordWithArgon2id(
        credentials.password,
        config,
      );
      await manager.getRepository(User).save(
        manager.getRepository(User).create({
          name: credentials.fullName,
          username: credentials.username,
          passwordHash,
          role: UserRole.SystemAdmin,
          status: AccountStatus.Active,
        }),
      );
    }

    let categoriesCreated = 0;

    for (const category of INITIAL_CATEGORIES) {
      const existingCategories = await manager.query<IdRow[]>(
        `SELECT id FROM asset_categories
         WHERE trim(name_ar) = $1 OR lower(trim(name_en)) = lower($2)
         LIMIT 1`,
        [category.nameAr, category.nameEn],
      );

      if (existingCategories.length === 0) {
        await manager.getRepository(AssetCategory).save(
          manager.getRepository(AssetCategory).create({
            nameAr: category.nameAr,
            nameEn: category.nameEn,
            description: null,
          }),
        );
        categoriesCreated += 1;
      }
    }

    const accounts = await manager.count(User);
    const categories = await manager.count(AssetCategory);

    return {
      adminCreated,
      adminSkipped: !adminCreated,
      categoriesCreated,
      categoriesSkipped: INITIAL_CATEGORIES.length - categoriesCreated,
      accounts,
      categories,
    };
  });
}

async function main(): Promise<void> {
  const config = parseEnv(process.env);
  const credentials = parseBootstrapCredentials(process.env);

  await AppDataSource.initialize();
  try {
    const result = await seedSetup(AppDataSource, credentials, config);
    const summary: SetupSeedSummary = {
      ...result,
      argon2id: argon2ParametersFromConfig(config),
    };
    console.log(`seed:setup complete: ${JSON.stringify(summary)}`);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(
      sanitizeSeedError(error, [process.env.BOOTSTRAP_ADMIN_PASSWORD]),
    );
    process.exitCode = 1;
  });
}

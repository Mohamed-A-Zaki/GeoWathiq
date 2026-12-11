import 'reflect-metadata';
import argon2 from 'argon2';
import { AssetCategory } from '../../modules/categories/entities/asset-category.entity';
import { User, UserRole } from '../../modules/users/entities/user.entity';
import { AppDataSource } from '../data-source';

/** Example categories seeded by DB-012 (PRD-015 examples). */
export const EXAMPLE_CATEGORIES = [
  'Light poles',
  'Trees',
  'Guide signs',
] as const;

const SEED_ADMIN_VARS = [
  'SEED_ADMIN_NAME',
  'SEED_ADMIN_EMAIL',
  'SEED_ADMIN_PASSWORD',
] as const;

export interface SeedAdminConfig {
  name: string;
  email: string;
  password: string;
}

export interface SeedResult {
  adminCreated: boolean;
  categoriesCreated: number;
}

/**
 * Reads the initial System Admin credentials from the environment and fails
 * with the missing variable names before anything touches the database.
 */
export function readSeedAdminConfig(
  env: NodeJS.ProcessEnv = process.env,
): SeedAdminConfig {
  const missing = SEED_ADMIN_VARS.filter((name) => {
    const value = env[name];
    return value === undefined || value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required seed environment variable(s): ${missing.join(', ')}. ` +
        'Provide them in the environment (or a local .env file) before running `yarn seed`.',
    );
  }

  return {
    name: env.SEED_ADMIN_NAME!.trim(),
    email: env.SEED_ADMIN_EMAIL!.trim().toLowerCase(),
    password: env.SEED_ADMIN_PASSWORD!,
  };
}

/**
 * Seeds the initial System Admin (only when no System Admin exists) and the
 * three example categories, inside one transaction. Safe to run repeatedly.
 */
export async function runSeed(config: SeedAdminConfig): Promise<SeedResult> {
  return AppDataSource.transaction(async (manager) => {
    let adminCreated = false;

    const adminCount = await manager.count(User, {
      where: { role: UserRole.SystemAdmin },
    });

    if (adminCount === 0) {
      const passwordHash = await argon2.hash(config.password, {
        type: argon2.argon2id,
      });

      await manager.save(
        manager.create(User, {
          name: config.name,
          email: config.email,
          passwordHash,
          role: UserRole.SystemAdmin,
          mustChangePassword: true,
        }),
      );
      adminCreated = true;
    }

    let categoriesCreated = 0;

    for (const name of EXAMPLE_CATEGORIES) {
      const categoryCount = await manager.count(AssetCategory, {
        where: { name },
      });

      if (categoryCount === 0) {
        await manager.save(manager.create(AssetCategory, { name }));
        categoriesCreated += 1;
      }
    }

    return { adminCreated, categoriesCreated };
  });
}

async function main(): Promise<void> {
  const config = readSeedAdminConfig();

  await AppDataSource.initialize();
  try {
    const result = await runSeed(config);
    const adminState = result.adminCreated
      ? 'System Admin created'
      : 'System Admin already exists';
    console.log(
      `Seed complete: ${adminState}; ${result.categoriesCreated} example category(ies) created.`,
    );
  } finally {
    await AppDataSource.destroy();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}

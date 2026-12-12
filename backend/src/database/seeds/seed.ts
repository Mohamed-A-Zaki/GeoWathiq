import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import argon2 from 'argon2';
import { In, type EntityManager } from 'typeorm';
import { uuidv7 } from 'uuidv7';
import { Asset } from '../../modules/assets/entities/asset.entity';
import { AssetCategory } from '../../modules/categories/entities/asset-category.entity';
import { User, UserRole } from '../../modules/users/entities/user.entity';
import { AppDataSource } from '../data-source';
import { buildDemoAssets, DEMO_CATEGORIES, DEMO_USERS } from './demo-data';
import { solidColorPng } from './placeholder-photo';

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
  demoUsersCreated: number;
  demoAssetsCreated: number;
}

interface DemoSeedResult {
  demoUsersCreated: number;
  demoAssetsCreated: number;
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

/** Absolute uploads directory the running app serves asset photos from. */
function uploadsRoot(): string {
  return path.resolve(process.env.UPLOADS_DIR ?? './uploads');
}

/**
 * Writes a small solid-colour PNG at `assets/<asset-id>/<uuid>.png`, matching
 * the path layout `StorageService` uses (ARCH-038, DB-014). The path is built
 * here, so it cannot escape the uploads root.
 */
async function writePlaceholderPhoto(
  relativePath: string,
  color: [number, number, number],
): Promise<void> {
  const root = uploadsRoot();
  const absolutePath = path.resolve(root, relativePath);

  if (!absolutePath.startsWith(root + path.sep)) {
    throw new Error(`Refusing to write a demo photo outside "${root}"`);
  }

  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, solidColorPng(64, color));
}

/**
 * Seeds the demo dataset (DB-014, TASK-066): ten Arabic asset categories, fifty
 * accounts (ten System Admins with password `admin`, forty Viewers with
 * password `user`), and three hundred assets across Riyadh with placeholder
 * photos. Safe to run repeatedly: users are matched by email and assets are
 * topped up to the target count.
 */
async function seedDemoData(manager: EntityManager): Promise<DemoSeedResult> {
  const categories = new Map<string, AssetCategory>();

  for (const definition of DEMO_CATEGORIES) {
    let category = await manager.findOne(AssetCategory, {
      where: { name: definition.name },
    });

    if (!category) {
      category = await manager.save(
        manager.create(AssetCategory, {
          name: definition.name,
          description: definition.description,
        }),
      );
    }

    categories.set(definition.name, category);
  }

  const demoUsers: User[] = [];
  let demoUsersCreated = 0;

  for (const definition of DEMO_USERS) {
    let user = await manager.findOne(User, {
      where: { email: definition.email },
    });

    if (!user) {
      const passwordHash = await argon2.hash(definition.password, {
        type: argon2.argon2id,
      });

      user = await manager.save(
        manager.create(User, {
          name: definition.name,
          email: definition.email,
          passwordHash,
          role: definition.role,
          mustChangePassword: false,
        }),
      );
      demoUsersCreated += 1;
    }

    demoUsers.push(user);
  }

  const adminIds = demoUsers
    .filter((user) => user.role === UserRole.SystemAdmin)
    .map((user) => user.id);

  if (adminIds.length === 0) {
    return { demoUsersCreated, demoAssetsCreated: 0 };
  }

  const definitions = buildDemoAssets();
  const existingAssets = await manager.count(Asset, {
    where: { createdByUserId: In(adminIds) },
  });
  let demoAssetsCreated = 0;

  for (let index = existingAssets; index < definitions.length; index += 1) {
    const definition = definitions[index];
    const category = categories.get(definition.categoryName);

    if (!category) {
      continue;
    }

    const id = uuidv7();
    const photoPath = `assets/${id}/${randomUUID()}.png`;

    await writePlaceholderPhoto(photoPath, definition.color);
    await manager.save(
      manager.create(Asset, {
        id,
        name: definition.name,
        categoryId: category.id,
        status: definition.status,
        location: definition.location,
        photoPath,
        notes: definition.notes,
        createdByUserId: adminIds[definition.creatorIndex % adminIds.length],
      }),
    );
    demoAssetsCreated += 1;
  }

  return { demoUsersCreated, demoAssetsCreated };
}

/**
 * Seeds the initial System Admin (only when no System Admin exists), the three
 * example categories, and the demo dataset, inside one transaction. Safe to run
 * repeatedly.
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

    const demo = await seedDemoData(manager);

    return { adminCreated, categoriesCreated, ...demo };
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
      `Seed complete: ${adminState}; ${result.categoriesCreated} example category(ies) created; ` +
        `${result.demoUsersCreated} demo user(s) and ${result.demoAssetsCreated} demo asset(s) created.`,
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

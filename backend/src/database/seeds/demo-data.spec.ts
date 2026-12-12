import { AssetStatus } from '../../modules/assets/entities/asset.entity';
import { UserRole } from '../../modules/users/entities/user.entity';
import {
  buildDemoAssets,
  DEMO_ADMIN_PASSWORD,
  DEMO_ASSET_COUNT,
  DEMO_CATEGORIES,
  DEMO_USERS,
  DEMO_VIEWER_PASSWORD,
} from './demo-data';

describe('demo users', () => {
  it('seeds fifty accounts: ten admins and forty viewers', () => {
    expect(DEMO_USERS).toHaveLength(50);
    expect(
      DEMO_USERS.filter((user) => user.role === UserRole.SystemAdmin),
    ).toHaveLength(10);
    expect(
      DEMO_USERS.filter((user) => user.role === UserRole.Viewer),
    ).toHaveLength(40);
  });

  it('uses admin for every admin and user for every viewer', () => {
    for (const user of DEMO_USERS) {
      const expected =
        user.role === UserRole.SystemAdmin
          ? DEMO_ADMIN_PASSWORD
          : DEMO_VIEWER_PASSWORD;

      expect(user.password).toBe(expected);
    }
  });

  it('keeps every email unique and uses meaningful Arabic names', () => {
    const emails = new Set(DEMO_USERS.map((user) => user.email));

    expect(emails.size).toBe(DEMO_USERS.length);
    expect(DEMO_USERS.every((user) => /[\u0600-\u06FF]/.test(user.name))).toBe(
      true,
    );
  });
});

describe('buildDemoAssets', () => {
  const assets = buildDemoAssets();

  it('builds exactly three hundred assets', () => {
    expect(assets).toHaveLength(DEMO_ASSET_COUNT);
  });

  it('covers every demo category evenly', () => {
    const perCategory = DEMO_ASSET_COUNT / DEMO_CATEGORIES.length;

    for (const category of DEMO_CATEGORIES) {
      expect(
        assets.filter((asset) => asset.categoryName === category.name),
      ).toHaveLength(perCategory);
    }
  });

  it('uses all three statuses with the intended distribution', () => {
    const count = (status: AssetStatus) =>
      assets.filter((asset) => asset.status === status).length;

    expect(count(AssetStatus.Good)).toBe(210);
    expect(count(AssetStatus.NeedsMaintenance)).toBe(60);
    expect(count(AssetStatus.OutOfService)).toBe(30);
  });

  it('places every asset inside the Riyadh bounding box', () => {
    for (const asset of assets) {
      const [lng, lat] = asset.location.coordinates;

      expect(lat).toBeGreaterThanOrEqual(24.55);
      expect(lat).toBeLessThanOrEqual(24.91);
      expect(lng).toBeGreaterThanOrEqual(46.4);
      expect(lng).toBeLessThanOrEqual(46.96);
    }
  });

  it('assigns a creator index inside the ten admins', () => {
    for (const asset of assets) {
      expect(asset.creatorIndex).toBeGreaterThanOrEqual(0);
      expect(asset.creatorIndex).toBeLessThan(10);
    }
  });

  it('is deterministic', () => {
    expect(buildDemoAssets()).toEqual(assets);
  });
});

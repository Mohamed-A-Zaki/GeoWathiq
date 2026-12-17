import { isPointInsideKsa } from '../../common/location/ksa-boundary';
import {
  AssetStatus,
  type GeoJsonPoint,
} from '../../modules/assets/entities/asset.entity';
import {
  AccountStatus,
  UserRole,
} from '../../modules/users/entities/user.entity';

/** Demo dataset revision recorded in command output (TEST-CONDITIONS). */
export const DEMO_SEED_REVISION = 1;

export const DEMO_ACCOUNT_COUNT = 50;
export const DEMO_SYSTEM_ADMIN_COUNT = 10;
export const DEMO_VIEWER_COUNT = 40;
export const DEMO_ACTIVE_ACCOUNT_COUNT = 40;
export const DEMO_INACTIVE_ACCOUNT_COUNT = 10;
export const DEMO_ACTIVE_SYSTEM_ADMIN_COUNT = 8;
export const DEMO_INACTIVE_SYSTEM_ADMIN_COUNT = 2;
export const DEMO_ACTIVE_VIEWER_COUNT = 32;
export const DEMO_INACTIVE_VIEWER_COUNT = 8;

export const DEMO_CATEGORY_COUNT = 10;
export const DEMO_INITIAL_CATEGORY_COUNT = 3;
export const DEMO_TEST_CATEGORY_COUNT = 7;

export const DEMO_NON_DELETED_ASSET_COUNT = 10_000;
export const DEMO_SOFT_DELETED_ASSET_COUNT = 100;
export const DEMO_TOTAL_ASSET_COUNT =
  DEMO_NON_DELETED_ASSET_COUNT + DEMO_SOFT_DELETED_ASSET_COUNT;

/**
 * Photo selection is a deterministic permutation: multiplying the asset
 * index by 19 modulo 10,000 is a bijection (19 and 10,000 are coprime), so
 * slots 0..499 select exactly 500 assets spread across all categories, status
 * groups, coordinates, and dates. Slots 0..249 get PNG, 250..499 get JPG.
 */
export const DEMO_PHOTO_ASSET_COUNT = 500;
export const DEMO_PNG_PHOTO_COUNT = 250;
export const DEMO_JPG_PHOTO_COUNT = 250;
const DEMO_PHOTO_SELECTION_MULTIPLIER = 19;

export const DEMO_STATUS_GOOD_COUNT = 6_000;
export const DEMO_STATUS_NEEDS_MAINTENANCE_COUNT = 2_500;
export const DEMO_STATUS_OUT_OF_SERVICE_COUNT = 1_500;
const DEMO_STATUS_CYCLE = 20;
const DEMO_STATUS_GOOD_SLOTS = 12;
const DEMO_STATUS_NEEDS_MAINTENANCE_SLOTS = 5;
const DEMO_STATUS_MULTIPLIER = 7;

export const DEMO_DENSE_CLUSTER_ASSET_COUNT = 1_000;
export const DEMO_DENSE_CLUSTER_CENTER = {
  latitude: 24.7136,
  longitude: 46.6753,
} as const;

export const DEMO_REGISTRATION_DATE_START = '2026-01-01';
export const DEMO_REGISTRATION_DATE_END = '2026-11-30';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const DEMO_REGISTRATION_START_UTC = Date.UTC(2026, 0, 1, 0, 0, 0);
// 2026-01-01 through 2026-11-30 inclusive.
const DEMO_REGISTRATION_WINDOW_DAYS = 334;

export type DemoPhotoFormat = 'png' | 'jpg';

export interface DemoCategoryDefinition {
  nameAr: string;
  nameEn: string;
  description: string;
  itemLabel: string;
  color: [number, number, number];
}

function defineCategory(
  nameAr: string,
  nameEn: string,
  descriptionAr: string,
  descriptionEn: string,
  itemLabel: string,
  color: [number, number, number],
): DemoCategoryDefinition {
  return {
    nameAr,
    nameEn,
    description: `${descriptionAr} / ${descriptionEn}`,
    itemLabel,
    color,
  };
}

/**
 * Ten bilingual categories: the three initial categories from DB-012 plus
 * seven seeded test categories (TEST-CONDITIONS). `description` is the single
 * text column allowed by DB-017, filled with both languages.
 */
export const DEMO_CATEGORIES: readonly DemoCategoryDefinition[] = [
  defineCategory(
    'أعمدة الإنارة',
    'Light poles',
    'أعمدة إنارة الشوارع والطرق الرئيسية',
    'Street and main-road lighting poles',
    'عمود إنارة',
    [96, 125, 139],
  ),
  defineCategory(
    'الأشجار',
    'Trees',
    'أشجار الزينة والظل في الشوارع والحدائق',
    'Ornamental and shade trees on streets and in parks',
    'شجرة',
    [46, 125, 50],
  ),
  defineCategory(
    'اللوحات الإرشادية',
    'Guide signs',
    'لوحات إرشادية وتوجيهية للمرور والمشاة',
    'Traffic and pedestrian guide signs',
    'لوحة إرشادية',
    [21, 101, 192],
  ),
  defineCategory(
    'إشارات المرور',
    'Traffic signals',
    'إشارات المرور الضوئية عند التقاطعات',
    'Traffic light signals at intersections',
    'إشارة مرور',
    [198, 40, 40],
  ),
  defineCategory(
    'صناديق الكهرباء',
    'Electrical boxes',
    'صناديق توزيع الكهرباء في الأحياء',
    'Electricity distribution boxes in neighborhoods',
    'صندوق كهرباء',
    [255, 143, 0],
  ),
  defineCategory(
    'حاويات النفايات',
    'Waste containers',
    'حاويات النفايات في الشوارع والأحياء',
    'Waste containers on streets and in neighborhoods',
    'حاوية نفايات',
    [84, 110, 122],
  ),
  defineCategory(
    'مقاعد الحدائق',
    'Park benches',
    'مقاعد في الحدائق والمتنزهات العامة',
    'Benches in public parks and gardens',
    'مقعد حديقة',
    [121, 85, 72],
  ),
  defineCategory(
    'كاميرات المراقبة',
    'Surveillance cameras',
    'كاميرات مراقبة أمنية في المواقع الحيوية',
    'Security surveillance cameras at vital sites',
    'كاميرا مراقبة',
    [69, 90, 100],
  ),
  defineCategory(
    'صنابير المياه',
    'Water taps',
    'صنابير مياه للاستخدام العام',
    'Public water taps',
    'صنبور مياه',
    [0, 131, 143],
  ),
  defineCategory(
    'مواقف السيارات',
    'Parking lots',
    'مواقف سيارات منظمة في المرافق العامة',
    'Organized parking areas at public facilities',
    'موقف سيارات',
    [40, 53, 147],
  ),
];

export interface DemoUserDefinition {
  username: string;
  name: string;
  role: UserRole;
  status: AccountStatus;
}

const DEMO_ADMIN_NAMES = [
  'عبدالله بن محمد القحطاني',
  'سارة بنت فهد العتيبي',
  'محمد بن سعد الشهري',
  'نورة بنت عبدالعزيز الدوسري',
  'خالد بن إبراهيم العنزي',
  'منى بنت سليمان الحربي',
  'فهد بن عبدالرحمن الغامدي',
  'ريم بنت ناصر الزهراني',
  'سلطان بن أحمد المطيري',
  'هند بنت يوسف السبيعي',
] as const;

const DEMO_VIEWER_NAMES = [
  'أحمد بن علي الشمري',
  'لطيفة بنت سلطان البقمي',
  'عمر بن خالد الجهني',
  'أمل بنت محمد الرشيدي',
  'يوسف بن عبدالله العمري',
  'دانة بنت فيصل الطويرقي',
  'مشعل بن ناصر الحارثي',
  'غادة بنت سعد السلمي',
  'تركي بن عبدالعزيز الخالدي',
  'جواهر بنت إبراهيم القحطاني',
  'بندر بن محمد العتيبي',
  'شهد بنت أحمد الشهري',
  'راشد بن سالم الدوسري',
  'مريم بنت عبدالله العنزي',
  'زياد بن فهد الحربي',
  'نوف بنت خالد الغامدي',
  'سامي بن عمر الزهراني',
  'هيفاء بنت يوسف المطيري',
  'ناصر بن سعد السبيعي',
  'بدور بنت علي الشمري',
  'وليد بن راشد البقمي',
  'عبير بنت تركي الجهني',
  'ماجد بن سلطان الرشيدي',
  'رنا بنت مشعل العمري',
  'طلال بن بندر الطويرقي',
  'لمياء بنت سامي الحارثي',
  'إبراهيم بن ناصر السلمي',
  'أروى بنت زياد الخالدي',
  'حسن بن عبدالله القحطاني',
  'رغد بنت محمد العتيبي',
  'فيصل بن سعد الشهري',
  'جمانة بنت خالد الدوسري',
  'سعود بن أحمد العنزي',
  'ليان بنت فهد الحربي',
  'معاذ بن يوسف الغامدي',
  'شروق بنت عمر الزهراني',
  'راكان بن سامي المطيري',
  'دلال بنت ناصر السبيعي',
  'أنس بن راشد الشمري',
  'ريان بن تركي البقمي',
] as const;

function buildDemoUsers(): DemoUserDefinition[] {
  const users: DemoUserDefinition[] = [];

  DEMO_ADMIN_NAMES.forEach((name, index) => {
    users.push({
      username: `admin.${String(index + 1).padStart(2, '0')}`,
      name,
      role: UserRole.SystemAdmin,
      status:
        index < DEMO_ACTIVE_SYSTEM_ADMIN_COUNT
          ? AccountStatus.Active
          : AccountStatus.Inactive,
    });
  });

  DEMO_VIEWER_NAMES.forEach((name, index) => {
    users.push({
      username: `viewer.${String(index + 1).padStart(2, '0')}`,
      name,
      role: UserRole.Viewer,
      status:
        index < DEMO_ACTIVE_VIEWER_COUNT
          ? AccountStatus.Active
          : AccountStatus.Inactive,
    });
  });

  return users;
}

/** 10 System Admins and 40 Viewers; 40 active and 10 inactive. */
export const DEMO_USERS: readonly DemoUserDefinition[] = buildDemoUsers();

export const DEMO_ASSET_STATUSES = [
  AssetStatus.Good,
  AssetStatus.NeedsMaintenance,
  AssetStatus.OutOfService,
] as const;

/** Deterministic status distribution: 6,000 good, 2,500 maintenance, 1,500 out. */
export function demoAssetStatus(assetIndex: number): AssetStatus {
  const slot = (assetIndex * DEMO_STATUS_MULTIPLIER) % DEMO_STATUS_CYCLE;

  if (slot < DEMO_STATUS_GOOD_SLOTS) {
    return AssetStatus.Good;
  }

  if (slot < DEMO_STATUS_GOOD_SLOTS + DEMO_STATUS_NEEDS_MAINTENANCE_SLOTS) {
    return AssetStatus.NeedsMaintenance;
  }

  return AssetStatus.OutOfService;
}

/** Assets rotate across all ten categories. */
export function demoAssetCategoryIndex(assetIndex: number): number {
  return assetIndex % DEMO_CATEGORY_COUNT;
}

const DEMO_STREETS = [
  'شارع الملك فهد',
  'طريق الملك عبدالله',
  'شارع العليا العام',
  'طريق الملك سلمان',
  'شارع الأمير محمد بن عبدالعزيز',
  'شارع التخصصي',
  'طريق أنس بن مالك',
  'شارع موسى بن نصير',
  'طريق عمر بن عبدالعزيز',
  'شارع الإمام سعود بن فيصل',
  'الطريق الدائري الشرقي',
  'الطريق الدائري الشمالي',
  'شارع خريص',
  'طريق مكة المكرمة',
  'شارع الستين',
] as const;

const DEMO_DISTRICTS = [
  'حي العليا',
  'حي الملقا',
  'حي حطين',
  'حي النخيل',
  'حي الياسمين',
  'حي الصحافة',
  'حي الوادي',
  'حي الربوة',
  'حي الملز',
  'حي السليمانية',
  'حي الورود',
  'حي النزهة',
  'حي المروج',
  'حي القرطبة',
  'حي الشفا',
  'حي العزيزية',
  'حي السويدي',
  'حي المنصورة',
  'حي الفيصلية',
  'حي المرسلات',
] as const;

const GOOD_NOTES = [
  'تم التحقق من السلامة أثناء الجولة الميدانية',
  'الأصل يعمل بشكل سليم',
] as const;

const MAINTENANCE_NOTES = [
  'تحتاج إلى صيانة دورية',
  'تلف جزئي يحتاج إلى معالجة',
  'بحاجة إلى استبدال قطع',
] as const;

const OUT_OF_SERVICE_NOTES = [
  'خارج الخدمة بانتظار الإصلاح',
  'متضررة ولا تعمل حاليًا',
] as const;

interface CitySpread {
  name: string;
  latitude: number;
  longitude: number;
  spreadLatitude: number;
  spreadLongitude: number;
}

/** City centres spread across Saudi Arabia; every generated point is checked. */
const SPREAD_CITIES: readonly CitySpread[] = [
  {
    name: 'Riyadh',
    latitude: 24.7136,
    longitude: 46.6753,
    spreadLatitude: 0.25,
    spreadLongitude: 0.25,
  },
  {
    name: 'Dammam',
    latitude: 26.35,
    longitude: 50.0,
    spreadLatitude: 0.12,
    spreadLongitude: 0.12,
  },
  {
    name: 'Buraydah',
    latitude: 26.326,
    longitude: 43.975,
    spreadLatitude: 0.25,
    spreadLongitude: 0.25,
  },
  {
    name: 'Hail',
    latitude: 27.5219,
    longitude: 41.6907,
    spreadLatitude: 0.25,
    spreadLongitude: 0.25,
  },
  {
    name: 'Madinah',
    latitude: 24.4672,
    longitude: 39.6111,
    spreadLatitude: 0.18,
    spreadLongitude: 0.18,
  },
  {
    name: 'Makkah',
    latitude: 21.3891,
    longitude: 39.8579,
    spreadLatitude: 0.12,
    spreadLongitude: 0.12,
  },
  {
    name: 'Abha',
    latitude: 18.2164,
    longitude: 42.5053,
    spreadLatitude: 0.12,
    spreadLongitude: 0.12,
  },
  {
    name: 'Tabuk',
    latitude: 28.3838,
    longitude: 36.555,
    spreadLatitude: 0.18,
    spreadLongitude: 0.18,
  },
  {
    name: 'Bisha',
    latitude: 19.9844,
    longitude: 42.6056,
    spreadLatitude: 0.18,
    spreadLongitude: 0.18,
  },
  {
    name: 'Sakaka',
    latitude: 29.9697,
    longitude: 40.2064,
    spreadLatitude: 0.18,
    spreadLongitude: 0.18,
  },
];

const DENSE_CLUSTER_GRID_SIZE = 32;
const DENSE_CLUSTER_SPAN_DEGREES = 0.004;
const SPREAD_GRID_SIDE = 17;
const SPREAD_GRID_CENTER_CELL = Math.floor(
  (SPREAD_GRID_SIDE * SPREAD_GRID_SIDE) / 2,
);
// Skip each city's exact centre cell so spread points never overlap the dense
// cluster centre; every other cell stays reachable (37 is coprime with 288).
const SPREAD_GRID_CELLS = SPREAD_GRID_SIDE * SPREAD_GRID_SIDE - 1;

function roundCoordinate(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function makeKsaPoint(latitude: number, longitude: number): GeoJsonPoint {
  const roundedLatitude = roundCoordinate(latitude);
  const roundedLongitude = roundCoordinate(longitude);

  if (!isPointInsideKsa(roundedLatitude, roundedLongitude)) {
    throw new Error(
      `Generated demo coordinate is outside the KSA boundary (${roundedLatitude}, ${roundedLongitude})`,
    );
  }

  return {
    type: 'Point',
    coordinates: [roundedLongitude, roundedLatitude],
  };
}

/** 1,000 denser points within roughly one square kilometre of central Riyadh. */
export function demoDenseClusterLocation(index: number): GeoJsonPoint {
  const cell = index % (DENSE_CLUSTER_GRID_SIZE * DENSE_CLUSTER_GRID_SIZE);
  const column = cell % DENSE_CLUSTER_GRID_SIZE;
  const row = Math.floor(cell / DENSE_CLUSTER_GRID_SIZE);
  const rowOffset = (row / (DENSE_CLUSTER_GRID_SIZE - 1)) * 2 - 1;
  const columnOffset = (column / (DENSE_CLUSTER_GRID_SIZE - 1)) * 2 - 1;

  return makeKsaPoint(
    DEMO_DENSE_CLUSTER_CENTER.latitude + rowOffset * DENSE_CLUSTER_SPAN_DEGREES,
    DEMO_DENSE_CLUSTER_CENTER.longitude +
      columnOffset * DENSE_CLUSTER_SPAN_DEGREES,
  );
}

/** Deterministic point spread around one of the KSA city centres. */
export function demoSpreadLocation(sequence: number): GeoJsonPoint {
  const city = SPREAD_CITIES[sequence % SPREAD_CITIES.length];
  const rawCell = (sequence * 37) % SPREAD_GRID_CELLS;
  const cell = rawCell >= SPREAD_GRID_CENTER_CELL ? rawCell + 1 : rawCell;
  const column = cell % SPREAD_GRID_SIDE;
  const row = Math.floor(cell / SPREAD_GRID_SIDE);
  const rowOffset = (row - 8) / 8;
  const columnOffset = (column - 8) / 8;

  return makeKsaPoint(
    city.latitude + rowOffset * city.spreadLatitude,
    city.longitude + columnOffset * city.spreadLongitude,
  );
}

/** Non-deleted assets 0..999 form a dense Riyadh cluster. */
export function demoAssetLocation(
  assetIndex: number,
  softDeleted: boolean,
): GeoJsonPoint {
  if (!softDeleted && assetIndex < DEMO_DENSE_CLUSTER_ASSET_COUNT) {
    return demoDenseClusterLocation(assetIndex);
  }

  const spreadSequence = softDeleted
    ? DEMO_NON_DELETED_ASSET_COUNT - DEMO_DENSE_CLUSTER_ASSET_COUNT + assetIndex
    : assetIndex - DEMO_DENSE_CLUSTER_ASSET_COUNT;

  return demoSpreadLocation(spreadSequence);
}

/**
 * Returns the deterministic photo slot (0..499) for a non-deleted asset
 * index, or null when that asset has no photo.
 */
export function demoPhotoSlot(assetIndex: number): number | null {
  const slot =
    (assetIndex * DEMO_PHOTO_SELECTION_MULTIPLIER) %
    DEMO_NON_DELETED_ASSET_COUNT;

  return slot < DEMO_PHOTO_ASSET_COUNT ? slot : null;
}

/** Slots 0..249 are PNG and slots 250..499 are JPG: 250 of each format. */
export function demoPhotoFormat(assetIndex: number): DemoPhotoFormat | null {
  const slot = demoPhotoSlot(assetIndex);

  if (slot === null) {
    return null;
  }

  return slot < DEMO_PNG_PHOTO_COUNT ? 'png' : 'jpg';
}

export function demoAssetName(
  assetIndex: number,
  category: DemoCategoryDefinition,
): string {
  const street = DEMO_STREETS[assetIndex % DEMO_STREETS.length];
  const district =
    DEMO_DISTRICTS[
      Math.floor(assetIndex / DEMO_STREETS.length) % DEMO_DISTRICTS.length
    ];

  return `${category.itemLabel} - ${street} - ${district} ${String(assetIndex + 1).padStart(5, '0')}`;
}

export function demoAssetNotes(
  status: AssetStatus,
  assetIndex: number,
): string {
  if (status === AssetStatus.NeedsMaintenance) {
    return MAINTENANCE_NOTES[assetIndex % MAINTENANCE_NOTES.length];
  }

  if (status === AssetStatus.OutOfService) {
    return OUT_OF_SERVICE_NOTES[assetIndex % OUT_OF_SERVICE_NOTES.length];
  }

  return GOOD_NOTES[assetIndex % GOOD_NOTES.length];
}

/** Registration dates cover every day of 2026-01-01 through 2026-11-30. */
export function demoAssetCreatedAt(assetIndex: number): Date {
  const dayOffset = (assetIndex * 73) % DEMO_REGISTRATION_WINDOW_DAYS;
  const hour = (assetIndex * 7) % 24;
  const minute = (assetIndex * 13) % 60;

  return new Date(
    DEMO_REGISTRATION_START_UTC +
      dayOffset * DAY_MS +
      hour * HOUR_MS +
      minute * MINUTE_MS,
  );
}

/** Soft-deleted rows are registered in the same window and deleted 1-5 days later. */
export function demoSoftDeletedTimestamps(deletedIndex: number): {
  createdAt: Date;
  deletedAt: Date;
} {
  const createdAt = demoAssetCreatedAt(
    DEMO_NON_DELETED_ASSET_COUNT + deletedIndex,
  );
  const deletedAt = new Date(
    createdAt.getTime() + (1 + (deletedIndex % 5)) * DAY_MS,
  );

  return { createdAt, deletedAt };
}

import type { GeoJsonPoint } from '../../modules/assets/entities/asset.entity';
import { AssetStatus } from '../../modules/assets/entities/asset.entity';
import { UserRole } from '../../modules/users/entities/user.entity';

/**
 * Demo seed dataset for local development (DB-014, TASK-066). These are
 * throw-away accounts and records: the passwords are deliberately trivial and
 * must never be used outside a local, disposable database.
 */
export const DEMO_ADMIN_PASSWORD = 'admin';
export const DEMO_VIEWER_PASSWORD = 'user';
export const DEMO_ASSET_COUNT = 300;

export interface DemoCategoryDefinition {
  name: string;
  itemLabel: string;
  description: string;
  color: [number, number, number];
}

/** Ten meaningful Riyadh field-asset categories (DB-014). */
export const DEMO_CATEGORIES: DemoCategoryDefinition[] = [
  {
    name: 'أعمدة الإنارة',
    itemLabel: 'عمود إنارة',
    description: 'أعمدة إنارة الشوارع والطرق الرئيسية',
    color: [96, 125, 139],
  },
  {
    name: 'الأشجار',
    itemLabel: 'شجرة',
    description: 'أشجار الزينة والظل في الشوارع والحدائق',
    color: [46, 125, 50],
  },
  {
    name: 'اللوحات الإرشادية',
    itemLabel: 'لوحة إرشادية',
    description: 'لوحات إرشادية وتوجيهية للمرور والمشاة',
    color: [21, 101, 192],
  },
  {
    name: 'إشارات المرور',
    itemLabel: 'إشارة مرور',
    description: 'إشارات مرور ضوئية عند التقاطعات',
    color: [198, 40, 40],
  },
  {
    name: 'صناديق الكهرباء',
    itemLabel: 'صندوق كهرباء',
    description: 'صناديق توزيع الكهرباء في الأحياء',
    color: [255, 143, 0],
  },
  {
    name: 'حاويات النفايات',
    itemLabel: 'حاوية نفايات',
    description: 'حاويات النفايات في الشوارع والأحياء',
    color: [84, 110, 122],
  },
  {
    name: 'مقاعد الحدائق',
    itemLabel: 'مقعد حديقة',
    description: 'مقاعد في الحدائق والمتنزهات العامة',
    color: [121, 85, 72],
  },
  {
    name: 'كاميرات المراقبة',
    itemLabel: 'كاميرا مراقبة',
    description: 'كاميرات مراقبة أمنية في المواقع الحيوية',
    color: [69, 90, 100],
  },
  {
    name: 'صنابير المياه',
    itemLabel: 'صنبور مياه',
    description: 'صنابير مياه للاستخدام العام',
    color: [0, 131, 143],
  },
  {
    name: 'مواقف السيارات',
    itemLabel: 'موقف سيارات',
    description: 'مواقف سيارات منظمة في المرافق العامة',
    color: [40, 53, 147],
  },
];

export interface DemoUserDefinition {
  name: string;
  email: string;
  role: UserRole;
  password: string;
}

const DEMO_ADMINS = [
  {
    name: 'عبدالله بن محمد القحطاني',
    email: 'abdullah.alqahtani@geowathiq.sa',
  },
  { name: 'سارة بنت فهد العتيبي', email: 'sarah.alotaibi@geowathiq.sa' },
  { name: 'محمد بن سعد الشهري', email: 'mohammed.alshehri@geowathiq.sa' },
  { name: 'نورة بنت عبدالعزيز الدوسري', email: 'noura.aldosari@geowathiq.sa' },
  { name: 'خالد بن إبراهيم العنزي', email: 'khaled.alanazi@geowathiq.sa' },
  { name: 'منى بنت سليمان الحربي', email: 'mona.alharbi@geowathiq.sa' },
  { name: 'فهد بن عبدالرحمن الغامدي', email: 'fahd.alghamdi@geowathiq.sa' },
  { name: 'ريم بنت ناصر الزهراني', email: 'reem.alzahrani@geowathiq.sa' },
  { name: 'سلطان بن أحمد المطيري', email: 'sultan.almutairi@geowathiq.sa' },
  { name: 'هند بنت يوسف السبيعي', email: 'hind.alsubaie@geowathiq.sa' },
] as const;

const DEMO_VIEWERS = [
  { name: 'أحمد بن علي الشمري', email: 'ahmed.alshammari@geowathiq.sa' },
  { name: 'لطيفة بنت سلطان البقمي', email: 'latifa.albogami@geowathiq.sa' },
  { name: 'عمر بن خالد الجهني', email: 'omar.aljohani@geowathiq.sa' },
  { name: 'أمل بنت محمد الرشيدي', email: 'amal.alrashidi@geowathiq.sa' },
  { name: 'يوسف بن عبدالله العمري', email: 'yousef.alomari@geowathiq.sa' },
  { name: 'دانة بنت فيصل الطويرقي', email: 'dana.altuwaijri@geowathiq.sa' },
  { name: 'مشعل بن ناصر الحارثي', email: 'mishal.alharthi@geowathiq.sa' },
  { name: 'غادة بنت سعد السلمي', email: 'ghada.alsulami@geowathiq.sa' },
  { name: 'تركي بن عبدالعزيز الخالدي', email: 'turki.alkhaldi@geowathiq.sa' },
  {
    name: 'جواهر بنت إبراهيم القحطاني',
    email: 'jawahir.alqahtani@geowathiq.sa',
  },
  { name: 'بندر بن محمد العتيبي', email: 'bandar.alotaibi@geowathiq.sa' },
  { name: 'شهد بنت أحمد الشهري', email: 'shahad.alshehri@geowathiq.sa' },
  { name: 'راشد بن سالم الدوسري', email: 'rashed.aldosari@geowathiq.sa' },
  { name: 'مريم بنت عبدالله العنزي', email: 'mariam.alanazi@geowathiq.sa' },
  { name: 'زياد بن فهد الحربي', email: 'ziad.alharbi@geowathiq.sa' },
  { name: 'نوف بنت خالد الغامدي', email: 'nouf.alghamdi@geowathiq.sa' },
  { name: 'سامي بن عمر الزهراني', email: 'sami.alzahrani@geowathiq.sa' },
  { name: 'هيفاء بنت يوسف المطيري', email: 'haifa.almutairi@geowathiq.sa' },
  { name: 'ناصر بن سعد السبيعي', email: 'nasser.alsubaie@geowathiq.sa' },
  { name: 'بدور بنت علي الشمري', email: 'budur.alshammari@geowathiq.sa' },
  { name: 'وليد بن راشد البقمي', email: 'walid.albogami@geowathiq.sa' },
  { name: 'عبير بنت تركي الجهني', email: 'abeer.aljohani@geowathiq.sa' },
  { name: 'ماجد بن سلطان الرشيدي', email: 'majed.alrashidi@geowathiq.sa' },
  { name: 'رنا بنت مشعل العمري', email: 'rana.alomari@geowathiq.sa' },
  { name: 'طلال بن بندر الطويرقي', email: 'talal.altuwaijri@geowathiq.sa' },
  { name: 'لمياء بنت سامي الحارثي', email: 'lamia.alharthi@geowathiq.sa' },
  { name: 'إبراهيم بن ناصر السلمي', email: 'ibrahim.alsulami@geowathiq.sa' },
  { name: 'أروى بنت زياد الخالدي', email: 'arwa.alkhaldi@geowathiq.sa' },
  { name: 'حسن بن عبدالله القحطاني', email: 'hassan.alqahtani@geowathiq.sa' },
  { name: 'رغد بنت محمد العتيبي', email: 'raghad.alotaibi@geowathiq.sa' },
  { name: 'فيصل بن سعد الشهري', email: 'faisal.alshehri@geowathiq.sa' },
  { name: 'جمانة بنت خالد الدوسري', email: 'jumanah.aldosari@geowathiq.sa' },
  { name: 'سعود بن أحمد العنزي', email: 'saud.alanazi@geowathiq.sa' },
  { name: 'ليان بنت فهد الحربي', email: 'layan.alharbi@geowathiq.sa' },
  { name: 'معاذ بن يوسف الغامدي', email: 'muadh.alghamdi@geowathiq.sa' },
  { name: 'شروق بنت عمر الزهراني', email: 'shurooq.alzahrani@geowathiq.sa' },
  { name: 'راكان بن سامي المطيري', email: 'rakan.almutairi@geowathiq.sa' },
  { name: 'دلال بنت ناصر السبيعي', email: 'dalal.alsubaie@geowathiq.sa' },
  { name: 'أنس بن راشد الشمري', email: 'anas.alshammari@geowathiq.sa' },
  { name: 'ريان بن تركي البقمي', email: 'rayan.albogami@geowathiq.sa' },
] as const;

/** Ten System Admins (password `admin`) and forty Viewers (password `user`). */
export const DEMO_USERS: DemoUserDefinition[] = [
  ...DEMO_ADMINS.map((user) => ({
    ...user,
    role: UserRole.SystemAdmin,
    password: DEMO_ADMIN_PASSWORD,
  })),
  ...DEMO_VIEWERS.map((user) => ({
    ...user,
    role: UserRole.Viewer,
    password: DEMO_VIEWER_PASSWORD,
  })),
];

const DEMO_ADMIN_COUNT = DEMO_ADMINS.length;

const STREETS = [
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

const DISTRICTS = [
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
];

const MAINTENANCE_NOTES = [
  'تحتاج إلى صيانة دورية',
  'تلف جزئي يحتاج إلى معالجة',
  'بحاجة إلى استبدال قطع',
];

const OUT_OF_SERVICE_NOTES = [
  'خارج الخدمة بانتظار الإصلاح',
  'متضررة ولا تعمل حاليًا',
];

const RIYADH_BOUNDS = {
  minLat: 24.55,
  maxLat: 24.9,
  minLng: 46.4,
  maxLng: 46.95,
} as const;

const GRID_COLUMNS = 20;
const GRID_ROWS = DEMO_ASSET_COUNT / GRID_COLUMNS;

export interface DemoAssetDefinition {
  name: string;
  categoryName: string;
  status: AssetStatus;
  location: GeoJsonPoint;
  notes: string | null;
  creatorIndex: number;
  color: [number, number, number];
}

function roundCoordinate(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function jitter(index: number, axis: number): number {
  const step = (index * (axis === 0 ? 37 : 53) + axis * 11) % 17;

  return (step - 8) * 0.00015;
}

/** Deterministic Riyadh point for an asset; keeps the 300 points spread out. */
function locationFor(index: number): GeoJsonPoint {
  const column = index % GRID_COLUMNS;
  const row = Math.floor(index / GRID_COLUMNS) % GRID_ROWS;
  const lat =
    RIYADH_BOUNDS.minLat +
    (row / (GRID_ROWS - 1)) * (RIYADH_BOUNDS.maxLat - RIYADH_BOUNDS.minLat) +
    jitter(index, 0);
  const lng =
    RIYADH_BOUNDS.minLng +
    (column / (GRID_COLUMNS - 1)) *
      (RIYADH_BOUNDS.maxLng - RIYADH_BOUNDS.minLng) +
    jitter(index, 1);

  return {
    type: 'Point',
    coordinates: [
      roundCoordinate(clamp(lng, RIYADH_BOUNDS.minLng, RIYADH_BOUNDS.maxLng)),
      roundCoordinate(clamp(lat, RIYADH_BOUNDS.minLat, RIYADH_BOUNDS.maxLat)),
    ],
  };
}

/** 70% good, 20% needs maintenance, 10% out of service. */
function statusFor(index: number): AssetStatus {
  const bucket = index % 10;

  if (bucket === 9) {
    return AssetStatus.OutOfService;
  }

  if (bucket >= 7) {
    return AssetStatus.NeedsMaintenance;
  }

  return AssetStatus.Good;
}

function notesFor(index: number, status: AssetStatus): string | null {
  if (status === AssetStatus.NeedsMaintenance) {
    return MAINTENANCE_NOTES[index % MAINTENANCE_NOTES.length];
  }

  if (status === AssetStatus.OutOfService) {
    return OUT_OF_SERVICE_NOTES[index % OUT_OF_SERVICE_NOTES.length];
  }

  if (index % 5 === 0) {
    return GOOD_NOTES[index % GOOD_NOTES.length];
  }

  return null;
}

/**
 * Builds the deterministic 300-asset demo set, rotating the ten categories and
 * the ten demo admins as creators (DB-014).
 */
export function buildDemoAssets(): DemoAssetDefinition[] {
  return Array.from({ length: DEMO_ASSET_COUNT }, (_, index) => {
    const category = DEMO_CATEGORIES[index % DEMO_CATEGORIES.length];
    const status = statusFor(index);
    const serial = index + 1;
    const street = STREETS[(index * 7) % STREETS.length];
    const district = DISTRICTS[(index * 3) % DISTRICTS.length];

    return {
      name: `${category.itemLabel} ${serial} - ${street} (${district})`,
      categoryName: category.name,
      status,
      location: locationFor(index),
      notes: notesFor(index, status),
      creatorIndex: index % DEMO_ADMIN_COUNT,
      color: category.color,
    };
  });
}

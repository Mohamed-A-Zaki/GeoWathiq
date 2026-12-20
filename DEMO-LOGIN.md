# Demo Login Accounts

Local demo accounts for the GeoWathiq v2 demo database (local/test only — never use in production).

## Sign in

- **URL:** http://localhost:5173/login
- **Shared password for all 50 demo accounts:** `GeoWathiq!2026#Demo`

## Quick picks

| Role | Username | Name | Status |
|---|---|---|---|
| System Admin | `admin.01` | عبدالله بن محمد القحطاني | Active |
| System Admin | `admin.02` | سارة بنت فهد العتيبي | Active |
| Viewer | `viewer.01` | أحمد بن علي الشمري | Active |
| Viewer | `viewer.02` | لطيفة بنت سلطان البقمي | Active |

Inactive accounts (`admin.09`, `admin.10`, `viewer.33`–`viewer.40`) cannot sign in by design.

## System Admins (10)

| Username | Name | Status |
|---|---|---|
| `admin.01` | عبدالله بن محمد القحطاني | Active |
| `admin.02` | سارة بنت فهد العتيبي | Active |
| `admin.03` | محمد بن سعد الشهري | Active |
| `admin.04` | نورة بنت عبدالعزيز الدوسري | Active |
| `admin.05` | خالد بن إبراهيم العنزي | Active |
| `admin.06` | منى بنت سليمان الحربي | Active |
| `admin.07` | فهد بن عبدالرحمن الغامدي | Active |
| `admin.08` | ريم بنت ناصر الزهراني | Active |
| `admin.09` | سلطان بن أحمد المطيري | Inactive |
| `admin.10` | هند بنت يوسف السبيعي | Inactive |

## Viewers (40)

| Username | Name | Status |
|---|---|---|
| `viewer.01` | أحمد بن علي الشمري | Active |
| `viewer.02` | لطيفة بنت سلطان البقمي | Active |
| `viewer.03` | عمر بن خالد الجهني | Active |
| `viewer.04` | أمل بنت محمد الرشيدي | Active |
| `viewer.05` | يوسف بن عبدالله العمري | Active |
| `viewer.06` | دانة بنت فيصل الطويرقي | Active |
| `viewer.07` | مشعل بن ناصر الحارثي | Active |
| `viewer.08` | غادة بنت سعد السلمي | Active |
| `viewer.09` | تركي بن عبدالعزيز الخالدي | Active |
| `viewer.10` | جواهر بنت إبراهيم القحطاني | Active |
| `viewer.11` | بندر بن محمد العتيبي | Active |
| `viewer.12` | شهد بنت أحمد الشهري | Active |
| `viewer.13` | راشد بن سالم الدوسري | Active |
| `viewer.14` | مريم بنت عبدالله العنزي | Active |
| `viewer.15` | زياد بن فهد الحربي | Active |
| `viewer.16` | نوف بنت خالد الغامدي | Active |
| `viewer.17` | سامي بن عمر الزهراني | Active |
| `viewer.18` | هيفاء بنت يوسف المطيري | Active |
| `viewer.19` | ناصر بن سعد السبيعي | Active |
| `viewer.20` | بدور بنت علي الشمري | Active |
| `viewer.21` | وليد بن راشد البقمي | Active |
| `viewer.22` | عبير بنت تركي الجهني | Active |
| `viewer.23` | ماجد بن سلطان الرشيدي | Active |
| `viewer.24` | رنا بنت مشعل العمري | Active |
| `viewer.25` | طلال بن بندر الطويرقي | Active |
| `viewer.26` | لمياء بنت سامي الحارثي | Active |
| `viewer.27` | إبراهيم بن ناصر السلمي | Active |
| `viewer.28` | أروى بنت زياد الخالدي | Active |
| `viewer.29` | حسن بن عبدالله القحطاني | Active |
| `viewer.30` | رغد بنت محمد العتيبي | Active |
| `viewer.31` | فيصل بن سعد الشهري | Active |
| `viewer.32` | جمانة بنت خالد الدوسري | Active |
| `viewer.33` | سعود بن أحمد العنزي | Inactive |
| `viewer.34` | ليان بنت فهد الحربي | Inactive |
| `viewer.35` | معاذ بن يوسف الغامدي | Inactive |
| `viewer.36` | شروق بنت عمر الزهراني | Inactive |
| `viewer.37` | راكان بن سامي المطيري | Inactive |
| `viewer.38` | دلال بنت ناصر السبيعي | Inactive |
| `viewer.39` | أنس بن راشد الشمري | Inactive |
| `viewer.40` | ريان بن تركي البقمي | Inactive |

## Notes

- Source: `backend/src/database/seeds/demo-data.ts` (seed revision 1, 50 demo accounts) and verified against the local `geowathiq` database on 2026-12-20.
- The seed reads the password from `DEMO_PASSWORD`; the local demo database was seeded with `GeoWathiq!2026#Demo`.
- If you re-seed the demo database with a different `DEMO_PASSWORD`, that new value replaces this shared password.

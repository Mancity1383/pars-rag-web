# Pars RAG Web

رابط وب محلی پروژهٔ **Pars RAG** برای ساخت پایگاه دانش، ورود اسناد، تنظیم
بازیابی، مشاهده و اصلاح chunkها، آزمایش retrieval و گفت‌وگوی مستند با اسناد
فارسی و انگلیسی است. این برنامه با Next.js و TypeScript ساخته شده و مستقیماً
به `Pars RAG API` متصل می‌شود.

> این نسخه عمداً **تک‌کاربره و بدون login** است. برای انتشار عمومی حتماً در
> reverse proxy یا لایهٔ استقرار، authentication و TLS اضافه کنید.

## امکانات

- ایجاد، ویرایش و حذف پروژه‌های پایگاه دانش
- بارگذاری مستقیم فایل در storage محلی backend و افزودن URL
- نمایش زندهٔ وضعیت ingestion و خطای پردازش
- مشاهده، جست‌وجو و ویرایش chunkهای هر سند
- تعیین اولویت سند در retrieval
- انتخاب راهبردهای `vector`، `hybrid` و multi-query
- playground برای مشاهدهٔ نتایج واقعی retrieval و امتیازها
- پاسخ streaming از طریق SSE، همراه citation و نمایش مراحل RAG
- پشتیبانی رابط از متن فارسی/انگلیسی و محتوای RTL
- اجرای production به‌صورت standalone یا Docker

## معماری ارتباط

```mermaid
flowchart LR
    B[Browser] -->|HTTP / JSON| W[Next.js Web]
    W -->|Projects, files, chunks, retrieval| A[Pars RAG API]
    W -->|SSE chat stream| A
    A --> D[(Oracle + Vector/Text indexes)]
    A --> R[(Redis / ingestion worker)]
    A --> M[Embedding, reranker, NLI, LLM]
```

فایل‌ها به خود Next.js یا S3 ارسال نمی‌شوند؛ مرورگر آن‌ها را مستقیماً به endpoint
بارگذاری محلی API می‌فرستد. مدل‌های embedding و generation نیز در backend
تنظیم می‌شوند و هیچ API keyای نباید در فرانت قرار گیرد.

## پیش‌نیازها

1. **Node.js 20.9 یا جدیدتر** و npm 10 یا جدیدتر
2. یک نمونهٔ آماده و در حال اجرای `Pars RAG API`
3. دسترسی مرورگر به آدرس API، به‌طور پیش‌فرض `http://127.0.0.1:8000`

برای راه‌اندازی backend، در مخزن `six-figure-rag-api` راهنمای اصلی و
`docs/SETUP_FA.md` را دنبال کنید. مسیر سریع ویندوز:

```powershell
cd ..\six-figure-rag-api
py -3.12 scripts/bootstrap.py --profile standard --models required
docker compose up -d redis
.\scripts\run.ps1 -Mode oracle
.\scripts\run.ps1 -Mode api -Reload
```

مقادیر Oracle و provider مدل زبانی باید قبلاً در `.env` backend تنظیم شده
باشند. برای اطمینان، این دو آدرس باید پاسخ دهند:

- Health: <http://127.0.0.1:8000/health>
- API docs: <http://127.0.0.1:8000/docs>

## نصب و اجرای محلی فرانت

در PowerShell:

```powershell
git clone https://github.com/Mancity1383/pars-rag-web.git
cd six-figure-rag-web
Copy-Item .env.sample .env.local
npm ci
npm run dev
```

سپس <http://localhost:3000> را باز کنید. `npm ci` دقیقاً نسخه‌های ثبت‌شده در
`package-lock.json` را نصب می‌کند و برای setup قابل تکرار و CI مناسب‌تر است.

### تنظیم محیط

تنها متغیر لازم در `.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

این URL در مرورگر استفاده می‌شود؛ بنابراین `localhost` داخل این مقدار به دستگاه
کاربر اشاره می‌کند، نه لزوماً container یا server. در استقرار شبکه‌ای یک URL
قابل‌دسترسی برای مرورگر وارد کنید. متغیرهای `NEXT_PUBLIC_*` هنگام build در bundle
قرار می‌گیرند؛ بعد از تغییر آن‌ها dev server را restart و image production را
دوباره build کنید.

Backend به‌طور پیش‌فرض originهای زیر را مجاز می‌کند:

```dotenv
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

اگر فرانت را روی دامنه یا port دیگری اجرا می‌کنید، همان origin را به `.env`
backend اضافه و API را restart کنید. در production از wildcard استفاده نکنید.

## مسیر استفاده از برنامه

1. در صفحهٔ Projects یک پروژه بسازید.
2. در Sources فایل‌ها را بکشید و رها کنید یا یک URL معتبر اضافه کنید.
3. تا تبدیل وضعیت سند از `processing` به `completed` صبر کنید.
4. در صورت نیاز جزئیات سند را باز کنید، chunkها را ببینید/اصلاح کنید یا priority
   را تغییر دهید.
5. در Settings راهبرد retrieval و سقف candidate/context را تنظیم کنید.
6. پیش از گفتگو، در Retrieval Playground یک پرسش آزمایشی اجرا کنید.
7. یک conversation بسازید و سؤال را بفرستید؛ پاسخ و مراحل pipeline به‌صورت
   streaming نمایش داده می‌شوند.

## فرمت‌ها و محدودیت بارگذاری

فرمت‌های رابط با backend هم‌راستا هستند:

| گروه | پسوندها |
|---|---|
| PDF و Office | `pdf`, `doc`, `docx`, `ppt`, `pptx` |
| Spreadsheet | `xlsx`, `xls`, `xlsm`, `xltx`, `xltm`, `csv`, `tsv` |
| Text/Web/Data | `txt`, `md`, `html`, `htm`, `json` |
| Image | `png`, `jpg`, `jpeg`, `webp`, `gif`, `bmp`, `tif`, `tiff` |

حد عمومی فعلی رابط و backend برای سند **100 MB** است. تصاویر حداکثر **25 MB**
هستند؛ backend محدودیت pixel را نیز مستقل بررسی می‌کند. هر تغییر این محدودیت‌ها
باید هم‌زمان در UI و تنظیمات backend اعمال شود.

## فرمان‌های توسعه و انتشار

| فرمان | کاربرد |
|---|---|
| `npm run dev` | اجرای development روی port 3000 |
| `npm run lint` | بررسی ESLint |
| `npm run typecheck` | بررسی TypeScript بدون تولید فایل |
| `npm run check` | اجرای lint و type-check |
| `npm run build` | ساخت production و کنترل خطاهای build |
| `npm start` | اجرای build تولیدشده |

پیش از push:

```powershell
npm ci
npm run check
npm run build
```

## اجرای production بدون Docker

```powershell
$env:NEXT_PUBLIC_API_URL="https://api.example.com"
npm ci
npm run build
npm start
```

Next.js به‌طور پیش‌فرض روی port 3000 اجرا می‌شود. TLS، rate limiting، access
control و logging مرزی را به reverse proxy بسپارید.

## اجرای Docker

چون URL عمومی API هنگام build وارد JavaScript می‌شود، آن را به‌صورت build arg
ارسال کنید:

```powershell
docker build `
  --build-arg NEXT_PUBLIC_API_URL=http://127.0.0.1:8000 `
  -t pars-rag-web .

docker run --rm -p 3000:3000 pars-rag-web
```

اگر مرورگر کاربر و backend روی host هستند، `127.0.0.1:8000` درست است؛ اگر
کاربران از دستگاه دیگری وارد می‌شوند، دامنهٔ واقعی API را build کنید. image با
کاربر non-root و خروجی standalone اجرا می‌شود.

## ساختار مخزن

```text
src/app/                    routeها و صفحه‌های Next.js
src/app/(dashboard)/        پروژه، تنظیمات و گفتگو
src/components/chat/        input، پیام‌ها، citation و pipeline tracer
src/components/projects/    منابع، تنظیمات، chunkها و retrieval playground
src/components/layout/      shell و navigation برنامه
src/lib/api/                client مرکزی و مدیریت خطای HTTP
src/lib/types/              قراردادهای TypeScript متناظر با API عمومی
public/                     فایل‌های static
Dockerfile                  image چندمرحله‌ای production
.github/workflows/ci.yml    lint، type-check و build خودکار در GitHub Actions
```

## رفع اشکال

### صفحه باز می‌شود ولی projectها نمایش داده نمی‌شوند

ابتدا `http://127.0.0.1:8000/health` را در همان مرورگر باز کنید. سپس مقدار
`NEXT_PUBLIC_API_URL` و console مرورگر را بررسی کنید. اگر `Failed to fetch` یا
خطای CORS دیدید، origin فرانت را در `CORS_ALLOWED_ORIGINS` backend قرار دهید.

### فایل روی processing می‌ماند

وضعیت worker/Redis و logهای backend را ببینید. در مخزن API:

```powershell
.\scripts\run.ps1 -Mode check -StrictCheck
.\scripts\run.ps1 -Mode worker
```

نبودن مدل یا parser موردنیاز ingestion در UI قابل حل نیست و باید در backend
رفع شود.

### پاسخ chat نمی‌آید یا stream قطع می‌شود

تنظیم provider مدل زبانی و API key را در `.env` backend بررسی کنید. frontend
قطع‌شدن stream پیش از رویداد `done` را خطا محسوب می‌کند و سپس نسخهٔ persistشدهٔ
conversation را دوباره می‌خواند.

### تنظیم env اثر نکرده است

فرآیند `npm run dev` را متوقف و دوباره اجرا کنید. برای production باید
`npm run build` یا `docker build` نیز تکرار شود.

## امنیت و آماده‌سازی GitHub

- `.env.local`، `.env`، build output و `node_modules` را commit نکنید.
- هیچ secret یا database credentialای را با پیشوند `NEXT_PUBLIC_` قرار ندهید.
- این UI authentication داخلی ندارد؛ آن را بدون لایهٔ محافظ روی اینترنت عمومی
  قرار ندهید.
- URL backend را روی HTTPS تنظیم کنید تا مرورگر در صفحهٔ HTTPS درخواست mixed
  content را مسدود نکند.
- پیش از پذیرش مشارکت یا استفادهٔ عمومی، یک LICENSE مناسب به مخزن اضافه کنید.

## فناوری‌ها

Next.js 15، React 19، TypeScript، Tailwind CSS 4، React Markdown، React Dropzone
و Lucide Icons.

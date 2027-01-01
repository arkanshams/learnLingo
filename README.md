# learn Lingo

[فارسی](#فارسی) | [English](#english)

## فارسی

<div dir="rtl">

یک وب‌اپ موبایل برای مرور لغت‌های کلاس زبان. هر کارت یک گروه کلمه‌ی انگلیسی هم‌معنی است با معنی فارسی‌اش:

</div>

```text
big = large = huge = بزرگ
```

<div dir="rtl">

مدیر بعد از هر جلسه کلمه‌ها را وارد می‌کند و بقیه بدون ثبت‌نام، روی گوشی خودشان آن‌ها را می‌بینند و تمرین می‌کنند.

### امکانات

- **کلمات:** مرور بر اساس جلسه، ستاره‌دار کردن، فیلتر کلمه‌های سخت و جستجوی فوری فارسی و انگلیسی
- **فلش‌کارت:** مرور روزانه با جعبه‌ی لایتنر پنج‌خانه‌ای (۱، ۲، ۴، ۸ و ۱۶ روز) و تمرین آزاد هر جلسه
- **آزمون:** تا ۱۰ سوال مترادف، معنی و شنیداری، همراه با مرور اشتباه‌ها
- **تلفظ:** پخش زنده از Wikimedia Commons؛ اگر فایلی نبود، صدای انگلیسی خود گوشی. هیچ فایل صوتی‌ای ذخیره نمی‌شود.
- **آفلاین:** بعد از اولین باز شدن، همه‌چیز جز تلفظ و سوال‌های شنیداری بدون اینترنت کار می‌کند و اپ روی صفحه‌ی گوشی نصب می‌شود.
- **پنل مدیر:** ورود گروهی کلمه‌ها با پیش‌نمایش قابل ویرایش، تشخیص کلمه‌ی تکراری و تاریخ شمسی

پیشرفت، ستاره‌ها و تنظیمات هر نفر فقط روی گوشی خودش می‌ماند. اگر داده‌های مرورگر یا اپ پاک شود، این‌ها هم پاک می‌شوند.

### اجرا

به Node.js نسخه‌ی ۲۲ یا بالاتر نیاز دارد. فایل تنظیمات را بسازید و رمز مدیر را تعیین کنید:

</div>

```bash
git clone https://github.com/arkanshams/learnLingo.git
cd learnLingo
npm ci
cp server/.env.example server/.env
npm run set-password
npm run build
npm start
```

<div dir="rtl">

اپ روی `http://localhost:3100` باز می‌شود و پنل مدیر در `/admin` است. اپ به این صفحه لینک نمی‌دهد.

تنظیمات `server/.env`:

| نام | کاربرد |
| --- | --- |
| `HOST` و `PORT` | آدرس و پورت سرور؛ پیش‌فرض `127.0.0.1` و `3100` |
| `DATABASE_PATH` | محل فایل SQLite، نسبت به پوشه‌ی `server` |
| `WEB_DIR` | محل فایل‌های ساخته‌شده‌ی اپ |
| `ADMIN_PASSWORD_HASH` | هش رمز مدیر؛ با `npm run set-password` پر می‌شود |

روی سرور واقعی، اپ را پشت یک وب‌سرور با HTTPS بگذارید. بدون HTTPS، ورود مدیر و حالت آفلاین فقط روی `localhost` کار می‌کنند.

### تغییر رمز مدیر

این دستور رمز تازه را دو بار می‌پرسد و فقط هش آن را ذخیره می‌کند. رمز باید حداقل ۱۰ نویسه باشد.

</div>

```bash
npm run set-password
```

<div dir="rtl">

بعد اپ را یک بار ببندید و دوباره اجرا کنید. با تغییر رمز، همه‌ی ورودهای قبلی مدیر باطل می‌شوند.

### به‌روزرسانی

</div>

```bash
git pull
npm ci
npm run build
```

<div dir="rtl">

بعد اپ را دوباره اجرا کنید. تغییرهای دیتابیس موقع شروع، خودکار و داخل تراکنش انجام می‌شوند. کلمه‌ها و پیشرفت کاربران سر جایشان می‌مانند. روی گوشی‌ها پیام «نسخه‌ی تازه آماده‌ست» نشان داده می‌شود.

### سرور کوچک

روی سروری با رم کم، اپ را روی کامپیوتر خودتان بسازید و بسته‌ی آماده را بفرستید. فایل‌های پوشه‌ی `deploy` برای `learnlingo.ashams.top` و لینوکس x64 نوشته شده‌اند. برای هر به‌روزرسانی، روی کامپیوتر:

</div>

```bash
node deploy/pack.mjs
scp deploy/dist/learnlingo.tar.gz root@SERVER_IP:/root/
```

<div dir="rtl">

و بعد روی سرور، با کاربر root:

</div>

```bash
cd /root && rm -rf learnlingo-deploy && tar -xzf learnlingo.tar.gz --no-same-owner
bash learnlingo-deploy/2-install.sh
```

<div dir="rtl">

کلمه‌ها، رمز و تنظیمات سر جایشان می‌مانند. برای تغییر رمز روی این سرور:

</div>

```bash
node /var/www/learnlingo/app/server/dist/set-password.js /var/www/learnlingo/.env
systemctl restart learnlingo
```

<div dir="rtl">

### توسعه

هر کدام از دو دستور اول را در یک ترمینال جدا اجرا کنید:

</div>

```bash
npm run dev:server
npm run dev:web
npm test
npm run typecheck
```

<div dir="rtl">

| پوشه | محتوا |
| --- | --- |
| `web` | اپ و پنل مدیر: React، Vite، Tailwind و Dexie |
| `server` | API و پخش تلفظ: Fastify و SQLite |
| `shared` | منطق مشترک: خواندن متن، جستجو، لایتنر و آزمون |

</div>

## English

A mobile web app for reviewing vocabulary from an English class. Each card is a group of English synonyms with their Persian meaning:

```text
big = large = huge = بزرگ
```

The admin adds words after each class. Everyone else browses and practices on their own phone, with no sign-up. The interface is in Persian.

### Features

- **Words:** browse by session, star groups, filter hard words, and search instantly in Persian or English
- **Flashcards:** daily review with a five-box Leitner system (1, 2, 4, 8 and 16 days), plus free practice for each session
- **Quiz:** up to 10 synonym, meaning and listening questions, with a review of mistakes
- **Pronunciation:** streamed live from Wikimedia Commons, or spoken by the phone's own English voice when there is no recording. No audio is ever stored.
- **Offline:** after the first visit, everything except pronunciation and listening questions works without internet, and the app can be installed on the home screen.
- **Admin panel:** bulk import with an editable preview, duplicate detection and Jalali dates

Progress, stars and settings stay on each person's phone. Clearing the browser or app data clears them too.

### Run it

You need Node.js 22 or newer. Create the settings file and choose an admin password:

```bash
git clone https://github.com/arkanshams/learnLingo.git
cd learnLingo
npm ci
cp server/.env.example server/.env
npm run set-password
npm run build
npm start
```

The app opens at `http://localhost:3100`. The admin panel is at `/admin`; the app does not link to it.

Settings in `server/.env`:

| Name | Purpose |
| --- | --- |
| `HOST` and `PORT` | Server address and port, `127.0.0.1` and `3100` by default |
| `DATABASE_PATH` | SQLite file location, relative to the `server` folder |
| `WEB_DIR` | Location of the built web app |
| `ADMIN_PASSWORD_HASH` | Hash of the admin password, filled in by `npm run set-password` |

On a real server, put the app behind a web server with HTTPS. Without HTTPS, admin login and offline mode only work on `localhost`.

### Change the admin password

This command asks for the new password twice and saves only its hash. Use at least 10 characters.

```bash
npm run set-password
```

Then restart the app. Changing the password ends every existing admin login.

### Update

```bash
git pull
npm ci
npm run build
```

Then restart the app. Database changes run automatically at startup, inside a transaction. Words and everyone's progress are kept. Phones show a message when the new version is ready.

### Small servers

On a server with little memory, build on your own computer and send the ready package. The files in `deploy` are written for `learnlingo.ashams.top` and Linux x64. For each update, on your computer:

```bash
node deploy/pack.mjs
scp deploy/dist/learnlingo.tar.gz root@SERVER_IP:/root/
```

Then on the server, as root:

```bash
cd /root && rm -rf learnlingo-deploy && tar -xzf learnlingo.tar.gz --no-same-owner
bash learnlingo-deploy/2-install.sh
```

Words, the password and settings are kept. To change the password on this server:

```bash
node /var/www/learnlingo/app/server/dist/set-password.js /var/www/learnlingo/.env
systemctl restart learnlingo
```

### Development

Run each of the first two commands in its own terminal:

```bash
npm run dev:server
npm run dev:web
npm test
npm run typecheck
```

| Folder | Contents |
| --- | --- |
| `web` | App and admin panel: React, Vite, Tailwind and Dexie |
| `server` | API and pronunciation streaming: Fastify and SQLite |
| `shared` | Shared logic: text parsing, search, Leitner and quiz |

## منابع | Credits

- Phonetics: [Free Dictionary API](https://dictionaryapi.dev), based on Wiktionary
- Recordings: [Wikimedia Commons](https://commons.wikimedia.org), under each recording's own license
- License: [MIT](LICENSE)

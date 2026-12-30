# تشغيل تبيّن (المرحلة 2) محليًا

1. ثبّت Node.js بإصدار 20.9 أو أحدث (nodejs.org) ومحرر مثل VS Code.
2. أنشئ المشروع:
   npx create-next-app@latest tabayyan
   - TypeScript: Yes | ESLint: Yes | Tailwind CSS: Yes | src/ directory: Yes
   - App Router: Yes | React Compiler: No | import alias: @/*
3. cd tabayyan
4. npm install zod
5. احذف هذين الملفين: src/app/layout.tsx و src/app/page.tsx
6. انسخ من هذا المجلد إلى المشروع (وافق على الاستبدال):
   - src/app/globals.css   (يستبدل الموجود)
   - src/app/[locale]/     (مجلد جديد)
   - src/i18n/  src/components/  src/lib/   (مجلدات جديدة)
   - next.config.ts        (يستبدل الموجود)
   - supabase/             (للمرحلة 4، انسخه الآن فقط للحفظ)
7. انسخ .env.example إلى .env.local (خله UI_DEMO=true)
8. npm run dev ثم افتح http://localhost:3000

# TS-10 — Generics и Utility Types

Интерактивный каталог товаров демонстрирует обобщённые функции, интерфейсы и классы, а также Utility Types для создания и обновления моделей.

## Запуск
1. Установите Node.js (LTS).
2. Откройте терминал в этой папке.
3. Выполните `npm install`.
4. Выполните `npm run dev` и перейдите по адресу, который покажет Vite.

## Файлы
- `src/main.ts` — модель Product, generics `first<T>`, `getProperty<T, K>`, `Page<T>`, `Repository<T>`, типы ProductCard/ProductCreate/ProductPatch, Record, Result, Parameters/ReturnType и runtime-проверка.
- `src/style.css` — стили каталога, карточек и формы добавления.
- `index.html` — разметка страницы и точка входа.
- `package.json`, `tsconfig.json` — запуск Vite и строгая проверка TypeScript.

Проверка типов: `npm run build`.

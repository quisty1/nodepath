# Nodepath

[English](#english) · [Русский](#русский)

## English

A Russian-language Node.js, TypeScript and NestJS course for experienced frontend developers. It combines 32 lessons, 320 quick theory questions, eight coding exercises and four cumulative projects that run inside the browser.

![Learning path and lesson progress](docs/preview.png)

### Run locally

Use Node.js 22.13.0 or later:

```sh
npm ci
npm run dev
```

For checks, run `npm test`, `npm run typecheck`, and `npm run verify:missions`. The mission check compiles starter and reference projects and runs NestJS, HTTP and PGlite tests. The starters should fail their designated checks; the reference solutions should pass.

### Practice and progress

WebContainers execute learner code in the browser. Practice needs cross-origin isolation and HTTPS or localhost; Chrome and Edge are the primary supported paths. Theory remains available when the runtime cannot start. Mission databases are reset for each run, while progress and source files stay locally in browser storage. JSON transfers both; mission ZIP exports include starter configuration and executable tests.

`features/course/` holds the lesson content, `features/practice/` holds mission runtimes and tests, and `features/progress/` handles progress and backups.

## Русский

Русскоязычный игровой курс Node.js + TypeScript + NestJS для опытного фронтэндера: 32 урока, 320 быстрых теоретических заданий, восемь задач с кодом и четыре последовательные миссии с настоящим выполнением кода.

### Запуск

Требуется Node.js >=22.13. Установка: `npm ci`. Разработка: `npm run dev`.

Проверки: `npm test`, `npm run typecheck`, `npm run verify:missions`. Последняя команда самостоятельно готовит изолированный учебный harness в игнорируемом `work/`, компилирует каждый starter/reference и запускает реальные NestJS/PGlite/HTTP-тесты. Все эталоны должны пройти, все стартовые проекты — провалить предусмотренные проверки.

Сборка через установленный Sites helper: `node <sites-plugin>/scripts/build-site.mjs`. После сборки `npm start` запускает production preview Worker на localhost:8787.

### Устройство

- `features/course/`: 32 полностью написанных урока, вопросы, упражнения, официальные источники.
- `features/progress/`: чистая модель XP/повторений/серии дней, React provider, IndexedDB и резервные копии.
- `features/practice/`: WebContainers runtime, контроль владения процессами, четыре NestJS-проекта и накопительные acceptance tests.
- `components/`: маршрут, учебный поток, редактор CodeMirror, HTTP-клиент, профиль и адаптивная навигация.
- `worker/index.ts`: Sites/Vinext handler и обязательные COOP/COEP headers.

Node.js выполняется в WebContainers. Практика требует HTTPS (localhost разрешён), SharedArrayBuffer и cross-origin isolation. Chrome/Edge — основной проверенный путь. Safari/Firefox и блокировка third-party storage могут ограничивать запуск. Теория и черновики остаются доступны при ошибке среды. Первичная загрузка требует интернета. Пользовательский код не запускается сервером сайта.

Для PostgreSQL применяется PGlite с одним подключением. База пересоздаётся для каждого запуска; сохраняется исходный код, а не содержимое учебной базы. Промышленный pooling и многосоединённая конкурентность разбираются отдельно. Пароли хешируются настоящим scrypt через чистую JS-реализацию noble для совместимости WebContainers; результат проверен против Node.js crypto.scrypt.

### Прогресс и приватность

10 XP за первый пройденный урок, 50 XP за первую успешную миссию. Повторные запуски не увеличивают XP. Ошибки попадают на завтра; успешные отдельные повторения дают интервалы 3/7/14 дней, затем запись уходит из очереди. Ошибка в сессии сохраняет следующий повтор на завтра.

Прогресс — localStorage, исходники — IndexedDB. Экспорт/импорт JSON содержит оба вида данных. ZIP миссии включает исходники, lockfile и настоящие тесты. Формат резервных копий версионирован и валидируется до изменения данных. Результаты локальны, это не защищённая экзаменационная система.

Хостинг Sites приватный. Учебного аккаунта и синхронизации устройств нет.

### Учебное API

При запуске сессии создаются учебные пользователи alice@nodepath.test, bob@nodepath.test и admin@nodepath.test с паролем `nodepath-demo-42`. Эти данные относятся только к одноразовой учебной базе. С миссии 3 запрос `POST /auth/login` возвращает случайный Bearer token; `POST /auth/logout` отзывает его. С миссии 4 `POST /tasks` требует Idempotency-Key.

### Расширенная теория

Каждый урок содержит пять блоков: объяснение на 60–100 слов, конкретный пример и два вопроса. Ответы сохраняются по ID; весь материал можно читать отдельно. Существующие восемь задач с TypeScript идут после теории. Быстрые вопросы не загружают WebContainers.

Исходные ID заданий сохраняются. Ранее завершённые уроки и XP не сбрасываются: недостающие ответы показываются как «Добавлены задания». Для новых прохождений нужны все вопросы и задача с кодом, если она есть. Экспорт/импорт сохраняет прежний формат schemaVersion=1, новые ID поддерживаются теми же коллекциями ответов и повторений.

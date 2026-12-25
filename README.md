# GameLib

Учебный проект — платформа для инди-разработчиков: каталог игр с фильтрами, страницы проектов со скриншотами и ссылками, дневник разработки, лайки, комментарии, профили авторов и админ-панель. Интерфейс на русском и английском, есть светлая и тёмная темы.

## Стек

- **client** — React 18, TypeScript, Vite, React Router, i18next
- **server** — Node.js, Express 5, PostgreSQL (`pg`), JWT, bcrypt, multer
- **database** — SQL-схема и миграции

## Структура

```
client/src/api          запросы к API по доменам (auth, projects, devlogs, comments, admin)
client/src/pages        каталог, проект, devlog, профиль, мои проекты, админка
client/src/components   шапка, карточки, карусель, галерея, комментарии, формы
client/src/context      AuthContext, ThemeContext, ConfirmContext
client/src/i18n         словари ru/en и форматирование дат
server/src/routes       REST-маршруты
server/src/services     SQL-запросы и сборка DTO
server/src/middleware   проверка JWT, загрузка изображений
database/schema.sql     схема для чистой установки
database/migrations     миграции для уже работающей базы
```

## Как устроены ключевые системы

### Регистрация и доступ

`server/src/routes/auth.ts`, `server/src/middleware/auth.ts`, `client/src/context/AuthContext.tsx`.

Пароли хранятся как bcrypt-хеш, вход выдаёт JWT. На каждом защищённом запросе middleware читает роль и признак блокировки из БД, поэтому смена роли и бан действуют сразу, без перевыпуска токена. Гость может читать каталог и проекты, писать — только после входа. Роли: гость, пользователь, автор проекта (определяется по `projects.author_id`), администратор (`users.role`).

### Проекты и публикация

`server/src/routes/projects.ts`, `server/src/services/projects.ts`, `client/src/pages/MyProjectPage`, `client/src/pages/ProjectPage`.

Проект создаётся черновиком и виден только автору и администратору; после публикации попадает в каталог. Каталог поддерживает поиск, фильтры по категориям и жанрам, сортировки и пагинацию. Категории и жанры — справочники, связь с проектом через таблицы `project_categories` и `project_genres`. Просмотр опубликованного проекта увеличивает счётчик.

### Лайки и комментарии

`server/src/routes/projects.ts` (лайки), `server/src/routes/comments.ts`.

Лайк доступен только авторизованным и только для опубликованного проекта; запись в `project_likes` и пересчёт `projects.likes_count` идут в одной транзакции. Комментарии поддерживают один уровень ответов (`comments.parent_id`), редактирование и удаление своих; администратор может удалить любой. Текст ограничен 2000 символами.

### Дневник разработки

`server/src/routes/devlog.ts`, `client/src/pages/DevlogPage`.

Записи принадлежат проекту: черновик → публикация, закрепление одной записи, до 5 изображений на запись (таблица `devlog_images`, UUID-идентификаторы, порядок в `order_index`). Черновики видят только автор и администратор.

### Профиль и изображения

`server/src/routes/profile.ts`, `server/src/middleware/upload.ts`, `server/src/routes/uploads.ts`.

Профиль: аватар, описание, социальные ссылки, язык интерфейса. Загрузка идёт через `POST /api/uploads/images` (multipart, поле `images`, до 10 файлов по 5 МБ, JPEG/PNG/WebP/GIF); в БД сохраняются пути `/uploads/<файл>`, сами файлы лежат в `server/uploads` и не попадают в git.

### Админ-панель

`server/src/routes/admin.ts`, `client/src/pages/AdminUsersPage`.

Поиск пользователей, блокировка и разблокировка. Заблокированный не может войти, а выданный ранее токен перестаёт работать. Заблокировать себя или другого администратора нельзя.

### База данных

`database/schema.sql`, `database/migrations`, `server/src/config/db.ts`.

12 таблиц: пользователи и соцссылки, проекты и скриншоты, справочники категорий и жанров, лайки, devlog с изображениями, комментарии. Пул соединений и хелпер транзакций — в `config/db.ts`. Миграции идемпотентны и применяются к работающей базе без потери данных.

### Демо-данные и тесты

`server/src/seed.ts`, `server/tests/api.test.ts`.

Seed очищает таблицы, скачивает обложки из Steam и создаёт 48 профилей и 36 проектов. Тесты поднимают приложение на случайном порту, работают с отдельной БД `devhub_test` и проверяют авторизацию, профиль, бан, проекты, лайки, комментарии и devlog.

## Установка и запуск

Нужны Node.js 18+ и PostgreSQL 14+.

```bash
cd client && npm install
cd ../server && npm install
```

Скопируйте примеры окружения и заполните значения:

```bash
copy client\.env.example client\.env
copy server\.env.example server\.env
```

`client/.env`: `VITE_API_URL` (по умолчанию `/api`) и `SERVER_PROXY_TARGET` (по умолчанию `http://localhost:5000`).
`server/.env`: `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `DB_HOST`/`DB_PORT`/`DB_NAME`/`DB_USER`/`DB_PASSWORD`, обязательный `JWT_SECRET`, необязательный `UPLOADS_DIR`.

База для чистой установки (удаляет существующие таблицы GameLib):

```bash
psql -U postgres -d devhub -f database/schema.sql
```

Для уже работающей базы применяйте миграции по порядку из `database/migrations/`.

Запуск в двух терминалах:

```bash
cd server && npm run dev
cd client && npm run dev
```

Клиент — http://localhost:5173, API — http://localhost:5000, проверка API и БД — `GET /api/health`. В dev-режиме Vite проксирует `/api` и `/uploads` на сервер.

Демо-данные и тесты:

```bash
cd server
npm run seed
npm test
```

Аккаунты: `admin` / `admin` (администратор), `tester1` / `tester1`, остальные профили — пароль `gamelib123`.

## Скрипты

Клиент: `npm run dev`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run preview`.
Сервер: `npm run dev`, `npm run seed`, `npm run typecheck`, `npm run build`, `npm start`, `npm test`.

# T-AMADA frontend

Клиентская часть сервиса составного бронирования путешествий.

## Стек

- React 19;
- TypeScript;
- Vite;
- Tailwind CSS 4;
- Vitest и React Testing Library.

## Требования

- Node.js 24
- pnpm 12.18.0

Версия pnpm зафиксирована в поле `packageManager` файла `package.json`.

## Установка и запуск

```bash
corepack enable
pnpm install
pnpm dev
```

## Команды

- `pnpm dev` — запустить сервер разработки;
- `pnpm test` — запустить тесты в режиме наблюдения;
- `pnpm test:run` — выполнить тесты один раз;
- `pnpm lint` — проверить код ESLint;
- `pnpm format` — отформатировать файлы Prettier;
- `pnpm format:check` — проверить форматирование;
- `pnpm build` — собрать версию для публикации;
- `pnpm check` — выполнить все проверки проекта.

## Импорты

Псевдоним `@/*` указывает на папку `src`:

```ts
import App from '@/app/App'
```

## Запуск всего проекта через Docker

Установите Git и Docker Desktop, запустите Docker Desktop. Склонируйте три репозитория в одну папку:

```text
projects/
  t-amada-frontend/
  t-amada-services/
  t-amada-orchestrator/
```

Перейдите в папку `t-amada-frontend` и выполните:

```bash
docker compose up -d --build
```

Откройте http://localhost:5179. Первый запуск скачивает образы и зависимости и может занять несколько минут. Для просмотра состояния используйте `docker compose ps`, для журналов — `docker compose logs -f`.

Остановка без удаления данных — `docker compose down`. Данные баз сохраняются в Docker volumes. На новой установке создаются пустые заказы и тестовые данные сервисов. Сервисы обновляют тестовые данные при старте. При необходимости отключите сидирование через переменную окружения `RUN_SEED=false`.

Если репозитории лежат в других папках, укажите переменные `SERVICES_PATH` и `ORCHESTRATOR_PATH` с путями к ним. Порты 5179, 3001–3004, 8080, 5432, 5433, 6379, 9092 и 9200 должны быть свободны. Для запуска используется локальная конфигурация. Не используйте её для развёртывания в интернете.

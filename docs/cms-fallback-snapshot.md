# CMS fallback snapshot

Публичный сайт использует три уровня данных:

1. опубликованные данные Strapi;
2. последний успешный ответ CMS в Next.js Data Cache и in-process cache;
3. versioned JSON-снимок `apps/web/src/content/cms-snapshot.json`.

Снимок содержит только опубликованный контент, который уже проходит через
`ContentRepository`: страницы и блоки, операции, цены, акции, отзывы,
портфолио, до/после, блог, публикации в СМИ, материалы «Про болезни»,
навигацию и связанные медиа-метаданные. Секреты и токены в него не попадают.

## Как обновить снимок после переноса контента

На VPS один раз создать отдельный секрет и добавить его в
`/srv/drkav/deploy/env/web.env`:

```bash
openssl rand -hex 32
```

```dotenv
CMS_SNAPSHOT_SECRET=сгенерированное_значение
```

После того как CMS заполнена и staging открывается, выполнить из корня
репозитория:

```bash
cd /srv/drkav
export CMS_SNAPSHOT_URL=https://staging.drkav.ru
export CMS_SNAPSHOT_SECRET='то_же_значение_из_web.env'
pnpm snapshot:pull
```

Команда обращается к закрытому server-only endpoint, получает полный снимок и
атомарно заменяет JSON-файл. После этого пересобрать только web-контейнер:

```bash
docker compose --env-file deploy/env/compose.env \
  -f docker-compose.production.yml up -d --build web
```

Снимок нужно обновлять после существенных изменений контента и включать в
релиз вместе с кодом. Изменения, опубликованные в CMS, по-прежнему сразу
попадают на сайт через webhook и cache revalidation; снимок нужен только как
долгоживущий аварийный резерв после перезапуска или потери кэша.

Для нестандартных builder-страниц можно перед генерацией задать список путей:

```bash
export CMS_SNAPSHOT_BUILDER_PATHS='/special-page,/another-page'
```


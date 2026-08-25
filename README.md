# hono-url-shortener

A URL shortener API + frontend built with [Hono](https://hono.dev).
# URL Shortener

A small Hono app that creates short links, redirects them, and tracks click counts. Links live in
memory, so restarting the server clears them.

## Run

```sh
npm install
npm run dev   # http://localhost:3000
npm test
```

## API

| Method   | Path               | Description                                                 |
| -------- | ------------------ | ----------------------------------------------------------- |
| `POST`   | `/api/links`       | Create a link. Body: `{ "url": "...", "slug": "optional" }` |
| `GET`    | `/api/links`       | List links, newest first                                    |
| `GET`    | `/api/links/:slug` | Stats for one link (including `clicks`)                     |
| `DELETE` | `/api/links/:slug` | Delete a link                                               |
| `GET`    | `/:slug`           | 302 redirect to the target and increment its click count    |
| `GET`    | `/`                | Minimal frontend for creating, following and deleting links |

```sh
curl -X POST localhost:3000/api/links -H 'content-type: application/json' \
  -d '{"url":"https://hono.dev","slug":"hono"}'
curl -i localhost:3000/hono
curl localhost:3000/api/links/hono
```

Errors are returned as `{ "error": "..." }` with `400` (invalid `url`/`slug`), `409` (slug taken) or
`404` (unknown slug).

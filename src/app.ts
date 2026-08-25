import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { html } from 'hono/html'
import { LinkStore, SLUG_PATTERN, SlugTakenError } from './store'
import type { Link } from './store'
import { page } from './ui'

interface CreateBody {
  url?: unknown
  slug?: unknown
}

const normalizeUrl = (value: unknown): string => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HTTPException(400, { message: '"url" is required' })
  }
  let parsed: URL
  try {
    parsed = new URL(value.trim())
  } catch {
    throw new HTTPException(400, { message: '"url" must be an absolute URL' })
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new HTTPException(400, { message: 'Only http and https URLs are supported' })
  }
  return parsed.toString()
}

const normalizeSlug = (value: unknown): string | undefined => {
  if (value === undefined || value === null || value === '') {
    return undefined
  }
  if (typeof value !== 'string' || !SLUG_PATTERN.test(value)) {
    throw new HTTPException(400, {
      message: '"slug" may only contain letters, numbers, "-" and "_" (max 32 chars)',
    })
  }
  return value
}

export const createApp = (store: LinkStore = new LinkStore()) => {
  const app = new Hono()

  const withShortUrl = (c: { req: { url: string } }, link: Link) => ({
    ...link,
    shortUrl: new URL(`/${link.slug}`, c.req.url).toString(),
  })

  app.get('/', (c) => c.html(page()))

  app.post('/api/links', async (c) => {
    const body = await c.req.json<CreateBody>().catch(() => {
      throw new HTTPException(400, { message: 'Invalid JSON body' })
    })
    const url = normalizeUrl(body.url)
    const slug = normalizeSlug(body.slug)
    try {
      return c.json(withShortUrl(c, store.create(url, slug)), 201)
    } catch (e) {
      if (e instanceof SlugTakenError) {
        throw new HTTPException(409, { message: e.message })
      }
      throw e
    }
  })

  app.get('/api/links', (c) => c.json(store.list().map((link) => withShortUrl(c, link))))

  app.get('/api/links/:slug', (c) => {
    const link = store.get(c.req.param('slug'))
    if (!link) {
      throw new HTTPException(404, { message: 'Link not found' })
    }
    return c.json(withShortUrl(c, link))
  })

  app.delete('/api/links/:slug', (c) => {
    if (!store.delete(c.req.param('slug'))) {
      throw new HTTPException(404, { message: 'Link not found' })
    }
    return c.body(null, 204)
  })

  app.get('/:slug', (c) => {
    const link = store.recordClick(c.req.param('slug'))
    if (!link) {
      return c.html(html`<h1>404 — unknown short link</h1>`, 404)
    }
    return c.redirect(link.url, 302)
  })

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json({ error: err.message }, err.status)
    }
    console.error(err)
    return c.json({ error: 'Internal Server Error' }, 500)
  })

  return app
}

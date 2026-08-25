import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from './app'
import { LinkStore } from './store'

describe('url shortener', () => {
  let app: ReturnType<typeof createApp>

  const create = (body: unknown) =>
    app.request('/api/links', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })

  beforeEach(() => {
    app = createApp(new LinkStore())
  })

  it('creates a link with a generated slug', async () => {
    const res = await create({ url: 'https://hono.dev' })
    expect(res.status).toBe(201)
    const link = await res.json()
    expect(link.slug).toMatch(/^[a-zA-Z0-9]{7}$/)
    expect(link.url).toBe('https://hono.dev/')
    expect(link.clicks).toBe(0)
    expect(link.shortUrl).toBe(`http://localhost/${link.slug}`)
  })

  it('honors a custom slug and rejects duplicates', async () => {
    expect((await create({ url: 'https://hono.dev', slug: 'hono' })).status).toBe(201)
    const conflict = await create({ url: 'https://example.com', slug: 'hono' })
    expect(conflict.status).toBe(409)
    expect((await conflict.json()).error).toContain('already taken')
  })

  it.each([
    ['missing url', {}],
    ['relative url', { url: '/hono' }],
    ['unsupported protocol', { url: 'ftp://hono.dev' }],
    ['invalid slug', { url: 'https://hono.dev', slug: 'no spaces' }],
  ])('rejects %s', async (_name, body) => {
    expect((await create(body)).status).toBe(400)
  })

  it('redirects and counts clicks', async () => {
    const { slug } = await (await create({ url: 'https://hono.dev/docs', slug: 'docs' })).json()

    for (const _ of [1, 2, 3]) {
      const res = await app.request(`/${slug}`)
      expect(res.status).toBe(302)
      expect(res.headers.get('location')).toBe('https://hono.dev/docs')
    }

    const stats = await (await app.request(`/api/links/${slug}`)).json()
    expect(stats.clicks).toBe(3)
  })

  it('lists links and deletes them', async () => {
    await create({ url: 'https://hono.dev', slug: 'a' })
    await create({ url: 'https://example.com', slug: 'b' })

    expect(await (await app.request('/api/links')).json()).toHaveLength(2)

    expect((await app.request('/api/links/a', { method: 'DELETE' })).status).toBe(204)
    expect((await app.request('/api/links/a', { method: 'DELETE' })).status).toBe(404)
    expect(await (await app.request('/api/links')).json()).toHaveLength(1)
  })

  it('404s unknown slugs and unknown stats', async () => {
    expect((await app.request('/nope')).status).toBe(404)
    expect((await app.request('/api/links/nope')).status).toBe(404)
  })

  it('serves the frontend', async () => {
    const res = await app.request('/')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    expect(await res.text()).toContain('Hono URL Shortener')
  })
})

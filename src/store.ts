export interface Link {
  slug: string
  url: string
  clicks: number
  createdAt: string
}

const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export const SLUG_PATTERN = /^[a-zA-Z0-9_-]{1,32}$/

export class LinkStore {
  private links = new Map<string, Link>()

  create(url: string, slug?: string): Link {
    const key = slug ?? this.generateSlug()
    if (this.links.has(key)) {
      throw new SlugTakenError(key)
    }
    const link: Link = { slug: key, url, clicks: 0, createdAt: new Date().toISOString() }
    this.links.set(key, link)
    return link
  }

  get(slug: string): Link | undefined {
    return this.links.get(slug)
  }

  list(): Link[] {
    return [...this.links.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  delete(slug: string): boolean {
    return this.links.delete(slug)
  }

  recordClick(slug: string): Link | undefined {
    const link = this.links.get(slug)
    if (!link) {
      return undefined
    }
    link.clicks++
    return link
  }

  private generateSlug(length = 7): string {
    for (let attempt = 0; attempt < 10; attempt++) {
      let slug = ''
      for (let i = 0; i < length; i++) {
        slug += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
      }
      if (!this.links.has(slug)) {
        return slug
      }
    }
    return this.generateSlug(length + 1)
  }
}

export class SlugTakenError extends Error {
  constructor(slug: string) {
    super(`Slug "${slug}" is already taken`)
    this.name = 'SlugTakenError'
  }
}

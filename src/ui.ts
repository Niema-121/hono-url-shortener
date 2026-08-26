export const page = () => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Hono URL Shortener</title>
    <style>
      :root { color-scheme: light dark; }
      * { box-sizing: border-box; }
      body {
        margin: 0 auto;
        padding: 2.5rem 1.25rem 4rem;
        max-width: 44rem;
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
        line-height: 1.5;
      }
      h1 { margin: 0 0 .25rem; font-size: 1.75rem; }
      p.sub { margin: 0 0 2rem; opacity: .7; }
      form { display: flex; flex-wrap: wrap; gap: .75rem; margin-bottom: 1rem; }
      input {
        flex: 1 1 16rem; padding: .6rem .75rem; font-size: 1rem;
        border: 1px solid rgba(127,127,127,.5); border-radius: .5rem; background: transparent;
        color: inherit;
      }
      input#slug { flex: 0 1 10rem; }
      button {
        padding: .6rem 1.1rem; font-size: 1rem; font-weight: 600; cursor: pointer;
        border: 0; border-radius: .5rem; background: #ff5c00; color: #fff;
      }
      button:disabled { opacity: .6; cursor: progress; }
      #message { min-height: 1.5rem; margin: 0 0 1.5rem; font-size: .95rem; }
      #message.error { color: #d33; }
      #message.success { color: #0a0; }
      table { width: 100%; border-collapse: collapse; font-size: .95rem; }
      th, td { text-align: left; padding: .55rem .5rem; border-bottom: 1px solid rgba(127,127,127,.25); }
      th:last-child, td:last-child { text-align: right; }
      td.target { max-width: 16rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .clicks { font-variant-numeric: tabular-nums; font-weight: 600; }
      .link-actions button { background: transparent; color: inherit; opacity: .6; padding: .2rem .4rem; }
      .empty { opacity: .6; padding: 1rem 0; }
    </style>
  </head>
  <body>
    <h1>🔥 Hono URL Shortener</h1>
    <p class="sub">Create short links, follow them, and watch the click counts.</p>

    <form id="create-form">
      <input id="url" name="url" type="text" placeholder="https://hono.dev" required />
      <input id="slug" name="slug" type="text" placeholder="custom-slug (optional)" />
      <button id="submit" type="submit">Shorten</button>
    </form>
    <p id="message"></p>

    <table>
      <thead>
        <tr><th>Short link</th><th>Target</th><th>Clicks</th><th></th></tr>
      </thead>
      <tbody id="links"></tbody>
    </table>

    <script>
      const message = document.getElementById('message')
      const tbody = document.getElementById('links')
      const submit = document.getElementById('submit')

      const say = (text, kind) => {
        message.textContent = text
        message.className = kind || ''
      }

      const render = (links) => {
        if (!links.length) {
          tbody.innerHTML = '<tr><td class="empty" colspan="4">No links yet.</td></tr>'
          return
        }
        tbody.innerHTML = ''
        for (const link of links) {
          const tr = document.createElement('tr')
          tr.dataset.slug = link.slug

          const shortCell = document.createElement('td')
          const anchor = document.createElement('a')
          anchor.href = '/' + link.slug
          anchor.target = '_blank'
          anchor.rel = 'noreferrer'
          anchor.textContent = '/' + link.slug
          shortCell.appendChild(anchor)

          const targetCell = document.createElement('td')
          targetCell.className = 'target'
          targetCell.title = link.url
          targetCell.textContent = link.url

          const clicksCell = document.createElement('td')
          clicksCell.className = 'clicks'
          clicksCell.textContent = link.clicks

          const actionsCell = document.createElement('td')
          actionsCell.className = 'link-actions'
          const remove = document.createElement('button')
          remove.type = 'button'
          remove.textContent = '✕'
          remove.title = 'Delete'
          remove.addEventListener('click', () => destroy(link.slug))
          actionsCell.appendChild(remove)

          tr.append(shortCell, targetCell, clicksCell, actionsCell)
          tbody.appendChild(tr)
        }
      }

      const refresh = async () => {
        const res = await fetch('/api/links')
        render(await res.json())
      }

      const destroy = async (slug) => {
        const res = await fetch('/api/links/' + encodeURIComponent(slug), { method: 'DELETE' })
        if (!res.ok) {
          say('Could not delete /' + slug, 'error')
          return
        }
        say('Deleted /' + slug, 'success')
        refresh()
      }

      document.getElementById('create-form').addEventListener('submit', async (event) => {
        event.preventDefault()
        submit.disabled = true
        try {
          const res = await fetch('/api/links', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              url: document.getElementById('url').value,
              slug: document.getElementById('slug').value,
            }),
          })
          const data = await res.json()
          if (!res.ok) {
            say(data.error || 'Something went wrong', 'error')
            return
          }
          say('Created ' + data.shortUrl, 'success')
          document.getElementById('url').value = ''
          document.getElementById('slug').value = ''
          refresh()
        } finally {
          submit.disabled = false
        }
      })

      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          refresh()
        }
      })

      window.addEventListener('pageshow', () => refresh())

      refresh()
    </script>
  </body>
</html>
`

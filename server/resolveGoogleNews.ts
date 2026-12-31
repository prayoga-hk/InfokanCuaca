// Link Google News berbentuk redirect; decode ke URL artikel aslinya.
export async function resolveGoogleNews(articleUrl: string): Promise<string | null> {
  try {
    const page = await fetch(articleUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
    })
    const html = await page.text()
    const id = html.match(/data-n-a-id="([^"]+)"/)?.[1]
    const ts = html.match(/data-n-a-ts="([^"]+)"/)?.[1]
    const sg = html.match(/data-n-a-sg="([^"]+)"/)?.[1]
    if (!id || !ts || !sg) return null

    const req = JSON.stringify([
      'garturlreq',
      [
        ['X', 'X', ['X', 'X'], null, null, 1, 1, 'US:en', null, 1, null, null, null, null, null, 0, 1],
        'X',
        'X',
        1,
        [1, 1, 1],
        1,
        1,
        null,
        0,
        0,
        null,
        0,
      ],
      id,
      ts,
      sg,
    ])
    const body = 'f.req=' + encodeURIComponent(JSON.stringify([[['Fbv4je', req]]]))
    const res = await fetch('https://news.google.com/_/DotsSplashUi/data/batchexecute', {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'Mozilla/5.0',
      },
      body,
    })
    const text = await res.text()
    const line = text.split('\n').find((l) => l.includes('"Fbv4je"') && l.includes('garturlres'))
    if (!line) return null
    const outer = JSON.parse(line) as unknown[]
    const inner = JSON.parse((outer[0] as unknown[])[2] as string) as unknown[]
    return typeof inner[1] === 'string' ? inner[1] : null
  } catch {
    return null
  }
}

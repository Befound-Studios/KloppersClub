"""Generate a static club page or audit consent coverage from the site root.
Run python tools/new-club-page.py cycling/index.html "Kloppers Cycling"
Run python tools/new-club-page.py --check before deploying.

Use only static public titles, canonical URLs and paths. Keep personal data,
search terms and transaction identifiers out of URLs, titles, form metadata
and downloadable filenames. For a known minor render data-under18="true"
on <html> before the shared script runs. If learned later, immediately call
KloppersConsent.markUnder18(). Never pass age, names, contact data or user IDs.

For a server-confirmed success only, call KloppersConsent.confirmed(name, nonce)
once in the successful response handler. Use login, sign_up, competition_entry
or club_registration with a unique random UUID per completed action, reused on
retries. Never use user IDs. The nonce is for local deduplication only.
Do not track clicks, page loads or URL flags as completed actions.
"""
import re,sys,html
from pathlib import Path
home=Path('index.html').read_text()
parts=re.findall(r'<(?:link|script) [^>]*?/cookie-choice\.(?:js|css)[^>]*>(?:</script>)?',home)
assert len(parts)==2
if sys.argv[1:]==['--check']:
    bad=[]
    for f in Path('.').rglob('*.html'):
        if any(d.startswith('.') or d in ('node_modules','tools') for d in f.parts):continue
        s=f.read_text()
        if re.search(r'<meta[^>]+http-equiv=["\x27]refresh',s,re.I):continue
        if (any(s.count(x)!=1 for x in parts) or 'googletagmanager.com/gtm.js' in s
                or 'gtag(' in s or 'kc-analytics-v1' in s or '<footer' not in s
                or 'rel="canonical"' not in s or s.find('<script')!=s.find(parts[1])):
            bad.append(str(f))
    if bad:sys.exit('Review consent integration on '+', '.join(bad))
    print('Club page consent checks passed')
else:
    path,title=sys.argv[1:]
    if not re.fullmatch(r'(?:[a-z][a-z0-9-]*/)+[a-z][a-z0-9-]*\.html',path):sys.exit('Use a static club path')
    f=Path(path)
    f.parent.mkdir(parents=True,exist_ok=True)
    canonical='https://kloppersclub.co.za/'+path.removesuffix('index.html')
    prefix=home[:home.index(parts[1])+len(parts[1])]
    title=html.escape(title)
    with f.open('x') as stream:
        stream.write(f'''{prefix}
<title>{title} | Kloppers Club</title>
<link rel="canonical" href="{canonical}">
</head><body><header><a href="/">Kloppers Club</a></header>
<main><h1>{title}</h1></main>
<footer><a href="/photography/privacy.html#cookies">Privacy</a></footer>
</body></html>''')

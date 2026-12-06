"""Generate the static homepage from the supplied editorial baseline.
Run with Python 3 and requirements-build.txt. Deployments serve committed HTML.
"""
from pathlib import Path
import re, json, html
import markdown

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT/'content/homepage.md').read_text()
parts = re.split(r'^## (.+)$', source, flags=re.M)
sections = dict(zip(parts[1::2], parts[2::2]))

def md(text):
    return markdown.markdown(text, extensions=['tables'])

def section(key):
    raw=re.sub(r'^\[.*\]\s*$', '', sections[key], flags=re.M).strip()
    eyebrow=re.search(r'^\*\*(.+?)\*\*',raw)[1]
    heading=re.search(r'^# (.+)$',raw,flags=re.M)[1]
    body=re.sub(r'^\*\*.+?\*\*\s*\n\s*# .+\n', '',raw, count=1).strip()
    return eyebrow,heading,body

def label(n,text):
    return f'<p class="eyebrow"><span>{n}</span> {text}</p>'

def title(text,phrase=None):
    if phrase: text=text.replace(phrase,f'<em>{phrase}</em>')
    return f'<h2>{text}</h2>'

def image(name,alt,cls='',eager=False,sizes='(max-width: 760px) 100vw, 80vw'):
    attrs='fetchpriority="high" loading="eager"' if eager else 'loading="lazy" decoding="async"'
    return f'<img class="{cls}" src="/assets/artwork/{name}-1024.webp" srcset="/assets/artwork/{name}-640.webp 640w, /assets/artwork/{name}-1024.webp 1024w, /assets/artwork/{name}-1672.webp 1672w" sizes="{sizes}" width="1672" height="941" alt="{alt}" {attrs}>'

def button(text='Partner with us',url='#contact',secondary=False):
    return f'<a class="button{" secondary" if secondary else ""}" href="{url}">{text}<span aria-hidden="true">↗</span></a>'

nav=[('renewal','Renewal Economy'),('intelligence','Kinship Intelligence'),('work','Our Work'),('cat-fawn','Our Origins'),('leadership','Leadership')]
header=f'''<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="nav-shell">
<a class="brand" href="#top" aria-label="Kinship Intelligence Institute home"><img src="/assets/logo-linear-skyblue.svg" width="190" height="43" alt="Kinship"><span>Intelligence Institute</span></a>
<button class="menu-toggle" aria-expanded="false" aria-controls="navigation" hidden>Menu <span aria-hidden="true">＋</span></button>
<nav id="navigation" aria-label="Main navigation">{''.join(f'<a href="#{id}">{name}</a>' for id,name in nav)}{button()}</nav>
</div></header>'''

e,h,b=section('Hero')
hero_paragraphs=b.split('\n\n')
hero=f'''<section class="hero" aria-labelledby="hero-title"><div class="hero-art">{image('woodland-ceremony','Musicians gather around a fire beneath an old tree, surrounded by deer, foxes, and owls.',eager=True,sizes='(max-width: 760px) 100vw, 70vw')}</div>
<div class="shell hero-content"><p class="eyebrow">Kinship Intelligence Institute</p><h1 id="hero-title">Fighting fire<br>with <em>fire.</em></h1>
<p class="hero-mantra">Planetary purpose.<br>Individual agency.<br>Collective power.</p>
<p class="hero-invitation">A nonprofit partner for people bringing mission-driven ideas into the world.</p><div class="hero-actions">{button()}{button('Explore our work','#work',True)}</div></div>
<div class="shell hero-bottom"><p>A different direction.<br>A world of possibility.</p><a href="#renewal" aria-label="Discover the Renewal Economy"><span aria-hidden="true">↓</span></a></div></section>
<div class="intro shell"><p class="intro-lead">{hero_paragraphs[1]}</p><div>{md(hero_paragraphs[2])}</div></div>'''

e,h,b=section('The stakes')
renewal=f'''<section id="renewal" class="section renewal"><span id="stakes" class="anchor"></span><div class="shell"><div class="section-heading">{label('01',e)}{title(h,'renewed the world?')}</div><div class="editorial two-col">{md(b)}</div>
<div class="principles" aria-label="A renewal economy"><div><span>Community-powered</span><p>Agency in people’s hands.</p></div><div><span>Decentralized</span><p>Power held in common.</p></div><div><span>Regenerative</span><p>Value that renews the world.</p></div></div></div></section>'''

e,h,b=section('Intelligence')
intro,rest=b.split('### What if we\'ve been asking the wrong questions?')
table,cooperate=rest.split('### Cooperation is the central organizing principle.')
tablehtml=md(table).replace('<table>','<table><caption class="sr-only">The conventional AI debate and the Kinship Intelligence alternative</caption>').replace('<th>','<th scope="col">')
intelligence=f'''<section id="intelligence" class="section"><span id="alignment" class="anchor"></span><div class="shell">
<div class="split-heading"><div>{label('02',e)}{title(h,"They're built to conquer.")}</div><div class="editorial">{md(intro)}</div></div>
<div class="comparison"><h3>What if we've been asking the wrong questions?</h3>{tablehtml}</div>
<div class="cooperation"><span id="agency" class="anchor"></span><h3>Cooperation is the central organizing principle.</h3><div class="editorial">{md(cooperate)}</div></div></div></section>'''

e,h,b=section('Economics')
economics=f'''<section id="economics" class="section economics"><div class="shell"><div class="section-heading">{label('03',e)}{title(h,'as big as the world.')}</div>
<figure class="wide-art">{image('constellation-commons','People gather around a glowing globe beneath a tree, linked by a constellation of shared possibilities.')}<figcaption>Intelligence, resources, and opportunity—held in common.</figcaption></figure>
<div class="editorial two-col">{md(b)}</div></div></section>'''

e,h,b=section('Social fabric')
social=f'''<section id="social-fabric" class="section"><div class="shell"><div class="split-heading"><div>{label('04',e)}{title(h,'deeds.')}<div class="agency-path" aria-label="A path from connection to collective action"><span>Find common ground</span><span>Combine capabilities</span><span>Act together</span></div></div><div class="editorial">{md(b)}</div></div></div></section>'''

e,h,b=section('Six dimensions of renewal')
intro=b.split('\n- **')[0]
dimensiondata=[]
for name,question,body in re.findall(r'- \*\*(.+?)\*\* — (.+?\?) (.+)',b): dimensiondata.append((name,question,body))
positions=[(50,7),(87,29),(87,71),(50,93),(13,71),(13,29)]
nodes=''.join(f'<a class="orbit-node node-{i}" href="#dimension-{name.lower()}" style="--x:{x}%;--y:{y}%"><span class="node-dot" aria-hidden="true"></span>{name}</a>' for i,((name,_,_),(x,y)) in enumerate(zip(dimensiondata,positions)))
paths=''.join(f'<path d="M {x} {y} Q 50 50 {xx} {yy}"/>' for i,(x,y) in enumerate(positions) for xx,yy in positions[i+1:])
dimensionlist=''.join(f'<article id="dimension-{name.lower()}" class="dimension"><span class="dimension-number">0{i+1}</span><div><h3>{name}</h3><p class="question">{q}</p><p>{body}</p></div></article>' for i,(name,q,body) in enumerate(dimensiondata))
dimensions=f'''<section id="dimensions" class="section dimensions"><span id="eras" class="anchor"></span><div class="shell"><div class="section-heading">{label('05',e)}{title(h,'ours to reshape.')}{md(intro)}</div><div class="living-system"><div class="orbit" aria-label="Six interconnected dimensions"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/>{paths}</svg><div class="orbit-center"><span>One living<br><strong>system.</strong></span></div>{nodes}</div><div class="dimensions-list">{dimensionlist}</div></div>
<figure class="world-art">{image('living-world','A connected landscape of forests, rivers, farms, wildlife, and communities, with threads of light linking the living world.')}<figcaption>Each dimension strengthens the others. None exists alone.</figcaption></figure></div></section>'''

e,h,b=section("The Institute's work")
intro=b.split('\n\n**Research.**')[0]
measures=b.split("### How do we know we're making a difference?")[1]
workitems=re.findall(r'\*\*(Research|Ethics|Policy|Action)\.\*\* (.+)',b)
work=f'''<section id="work" class="section"><span id="pillars" class="anchor"></span><div class="shell"><div class="section-heading">{label('06',e)}{title(h,'Action.')}{md(intro)}</div>
<div class="work-cycle">{''.join(f'<article><span class="cycle-number">0{i+1} <span aria-hidden="true">↗</span></span><h3>{name}.</h3><p>{body}</p></article>' for i,(name,body) in enumerate(workitems))}</div>
<aside class="measure"><span id="hearts" class="anchor"></span><h3>How do we know we're making a difference?</h3>{md(measures)}</aside></div></section>'''

e,h,b=section('Where the work matters')
benefit=f'''<section id="public-benefit" class="section benefit"><div class="shell"><div class="benefit-layout"><div>{label('07',e)}{title(h,'the most profitable.')}{image('living-workshop','Artisans create pottery, tend plants, and draw plans together in a lantern-lit woodland workshop.',sizes='(max-width: 760px) 100vw, 45vw')}</div><div class="editorial">{md(b)}<p class="status-note">These are areas of intended work. We are seeking partners to help shape, support, and evaluate them.</p>{button()}</div></div></div></section>'''

e,h,b=section('Origin story')
origins=f'''<section id="cat-fawn" class="section origins"><div class="shell"><div class="origin-heading"><div>{label('08',e)}{title(h,'Fawn.')}</div><img src="/assets/logo-stacked-white.svg" width="220" height="180" alt="Kinship cat-and-fawn symbol and wordmark" loading="lazy"></div><div class="editorial two-col">{md(b)}</div>
<figure class="film"><div class="video-frame"><iframe src="https://www.youtube.com/embed/o-VRMB0-R98" title="The Cat and the Fawn" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><figcaption><span>The Cat and the Fawn · Our philosophical origins</span><a href="https://www.youtube.com/watch?v=o-VRMB0-R98">Watch on YouTube <span aria-hidden="true">↗</span></a></figcaption></figure></div></section>'''

e,h,b=section('Leadership')
bio_parts=re.split(r'^### (.+)$',b,flags=re.M)
peoplefiles=['david-levine','zoe-poindexter','renee-smith','rick-gage','cornelia-klose','dylan-aubrey','william-thatcher']
people=''
for i,(name,raw) in enumerate(zip(bio_parts[1::2],bio_parts[2::2])):
 role=re.search(r'\*\*(.+)\*\*',raw)[1]; bio=re.sub(r'^\s*\*\*.+\*\*\s*','',raw).strip()
 people+=f'<article class="person"><img src="/assets/people/{peoplefiles[i]}.webp" width="480" height="480" alt="{name}" loading="lazy" decoding="async"><div class="person-content"><h3>{name}</h3><p class="role">{role}</p><details><summary>Read biography <span aria-hidden="true">＋</span></summary>{md(bio)}</details></div></article>'
leadership=f'''<section id="leadership" class="section leadership"><div class="shell"><div class="section-heading">{label('09',e)}{title(h,'kinship intelligence.')}{md(bio_parts[0])}</div><div class="people">{people}</div></div></section>'''

e,h,b=section('From research to practice')
b=b.replace('Kiduna is developing','<a href="https://www.kiduna.app/">Kiduna</a> is developing').replace('Kinship Systems helps','<a href="https://kinship.systems/">Kinship Systems</a> helps')
practice=f'''<section id="practice" class="section practice"><div class="shell split-heading"><div>{label('10',e)}{title(h,'what we do with them.')}</div><div class="editorial">{md(b)}<p class="small-links"><a href="https://www.kiduna.app/">Explore Kiduna <span aria-hidden="true">↗</span></a><a href="https://kinship.systems/">Kinship Systems <span aria-hidden="true">↗</span></a></p></div></div></section>'''

contact=(ROOT/'content/partnership.html').read_text()

footer='''<footer class="site-footer"><div class="shell"><div class="footer-main"><a class="brand" href="#top"><img src="/assets/logo-linear-skyblue.svg" width="190" height="43" alt="Kinship"><span>Intelligence Institute</span></a><p>Planetary purpose.<br>Individual agency.<br>Collective power.</p><div class="footer-invitation"><a href="#contact" class="button">Partner with us <span aria-hidden="true">↗</span></a><a href="#top" class="back-top">Back to the beginning <span aria-hidden="true">↑</span></a></div></div><div class="footer-bottom"><p>© <span data-year>2026</span> Kinship Intelligence Institute™</p><p>An independent nonprofit working for public benefit. <a href="/privacy.html">Privacy</a></p></div></div></footer>'''

schema={'@context':'https://schema.org','@type':'NGO','name':'Kinship Intelligence Institute','url':'https://www.kinship.institute/','logo':'https://www.kinship.institute/assets/logo-linear-skyblue.svg','description':'A nonprofit exploring how artificial intelligence, decentralized economic infrastructure, and social networks can serve human agency, collective action, and ecological renewal.'}
doc='''<!doctype html>
<html lang="en" class="no-js-nav"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kinship Intelligence Institute — A world renewed through cooperation</title>
<meta name="description" content="Planetary purpose. Individual agency. Collective power. A nonprofit redirecting AI, decentralized economics, and social networks toward a Renewal Economy.">
<link rel="canonical" href="https://www.kinship.institute/"><meta name="theme-color" content="#1C140D">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/goudy_heavyface_bt.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/avenir-book.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/colors_and_type.css"><link rel="stylesheet" href="/assets/site.css">
<meta property="og:type" content="website"><meta property="og:site_name" content="Kinship Intelligence Institute">
<meta property="og:url" content="https://www.kinship.institute/"><meta property="og:title" content="Fighting fire with fire. — Kinship Intelligence Institute">
<meta property="og:description" content="Planetary purpose. Individual agency. Collective power. Working together for a Renewal Economy.">
<meta property="og:image" content="https://www.kinship.institute/assets/artwork/woodland-ceremony-1672.webp"><meta property="og:image:width" content="1672"><meta property="og:image:height" content="941"><meta property="og:image:alt" content="Woodland artwork of people gathered around a fire.">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="Kinship Intelligence Institute"><meta name="twitter:description" content="Planetary purpose. Individual agency. Collective power."><meta name="twitter:image" content="https://www.kinship.institute/assets/artwork/woodland-ceremony-1672.webp">
'''+f'<script type="application/ld+json">{json.dumps(schema)}</script><script src="/assets/site.js" defer></script></head><body id="top">'+header+'<main id="main" tabindex="-1">'+hero+renewal+intelligence+economics+social+dimensions+work+benefit+origins+leadership+practice+contact+'</main>'+footer+'</body></html>'
(ROOT/'index.html').write_text(doc)
print('Built index.html with',len(peoplefiles),'directors and',len(dimensiondata),'interconnected dimensions.')

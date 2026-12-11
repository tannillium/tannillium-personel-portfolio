# Pixel sprites for the floating objects: three directions, colour + mono.
import math, sys, os
from PIL import Image, ImageDraw

OUT = sys.argv[1]
SS = 8  # supersample for clean shapes

def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

# ramps: shadow, base, light
R = {
  'metal': ['#4d524c', '#8d938a', '#c9cdc3'],
  'cream': ['#a9a497', '#e3dfd3', '#fbf9f2'],
  'lens':  ['#d6b24a', '#ffe27a', '#fff6c8'],
  'ember': ['#8c4a35', '#d58a6c', '#f0b79c'],
  'ochre': ['#8a6a2c', '#cfa86a', '#ecd29b'],
  'ring':  ['#6f5a3a', '#b99a68', '#e2cfa3'],
  'teal':  ['#3f6c6a', '#7fa9a6', '#b8d6d2'],
  'glass': ['#2c4a54', '#5e8f9c', '#a9d3dc'],
  'cat':   ['#9a6a3a', '#e09a52', '#f6c58e'],
  'duck':  ['#b48a1e', '#ecc444', '#fbe58f'],
  'beak':  ['#b35a1c', '#ef8a2e', '#f8b46a'],
  'red':   ['#8e1f1c', '#d6392e', '#f2735f'],
  'green': ['#3c6a2a', '#6fa14a', '#a8d27c'],
  'void':  ['#000000', '#050506', '#121216'],
  'disk':  ['#8c4a35', '#e08a4c', '#ffd28a'],
  'brew':  ['#2a1a12', '#4a2e1e', '#6e4630'],
  'paper': ['#b9b4a6', '#eeeae0', '#ffffff'],
}
INK = '#ece8de'; DARK = '#121412'

# --- shapes in unit space (0..1). Each part: (ramp, kind, args)
def circle(cx, cy, r): return ('ellipse', (cx - r, cy - r, cx + r, cy + r))
def ell(cx, cy, rx, ry): return ('ellipse', (cx - rx, cy - ry, cx + rx, cy + ry))
def rect(x0, y0, x1, y1): return ('rect', (x0, y0, x1, y1))
def poly(*pts): return ('poly', pts)
def band(cx, cy, rx, ry, rx2, ry2, half=None): return ('band', (cx, cy, rx, ry, rx2, ry2, half))
def pie(cx, cy, r, a0, a1): return ('pie', (cx, cy, r, a0, a1))
def blob(pts): return ('blob', pts)  # list of (x,y,r)

def flashlight(f=0):
    return [('metal', rect(.12, .42, .62, .6)), ('metal', poly((.6, .38), (.8, .3), (.8, .72), (.6, .64))),
            ('lens', rect(.8, .32, .86, .7)), ('ember', rect(.3, .38, .4, .43)),
            ('metal', rect(.08, .44, .13, .58))], [('px', INK, [(.2, .52), (.24, .52)])]

def plane(f=0):
    return [('paper', poly((.08, .52), (.92, .26), (.46, .58))),
            ('paper', poly((.46, .58), (.92, .26), (.52, .78))),
            ('cream', poly((.46, .58), (.92, .26), (.58, .62)))], []

def beachball(f=0):
    cx, cy, r = .5, .52, .4
    cols = ['red', 'cream', 'teal', 'cream', 'duck', 'cream']
    parts = [(c, pie(cx, cy, r, i * 60 - 90 + 15, (i + 1) * 60 - 90 + 15)) for i, c in enumerate(cols)]
    parts.append(('paper', circle(cx, cy, .07)))
    return parts, [('px', '#ffffff', [(.3, .3), (.33, .27), (.27, .34)])]

def saturn(f=0):
    return [('ring', band(.5, .52, .48, .14, .34, .07, 'back')), ('ochre', circle(.5, .48, .24)),
            ('ember', band(.5, .44, .24, .04, 0, 0, None)),
            ('ring', band(.5, .52, .48, .14, .34, .07, 'front'))], []

def cat(f=0):
    dy = [0, -.03, 0][f]; dx = [0, 0, -.05][f]
    parts = [('cream', rect(.3 + dx, .66 + dy, .7 + dx, .94 + dy)),
             ('metal', rect(.3 + dx, .64 + dy, .7 + dx, .7 + dy)),
             ('glass', circle(.5 + dx, .42 + dy, .3)),
             ('cat', poly((.33 + dx, .38 + dy), (.36 + dx, .2 + dy), (.46 + dx, .32 + dy))),
             ('cat', poly((.67 + dx, .38 + dy), (.64 + dx, .2 + dy), (.54 + dx, .32 + dy))),
             ('cat', ell(.5 + dx, .44 + dy, .19, .16)),
             ('ember', rect(.44 + dx, .76 + dy, .56 + dx, .82 + dy))]
    if f == 2:  # fleeing: legs out behind, tail streaming
        parts.append(('cream', rect(.7 + dx, .84 + dy, .9 + dx, .9 + dy)))
        parts.append(('cat', rect(.7 + dx, .7 + dy, .94 + dx, .74 + dy)))
    else:
        parts.append(('cat', poly((.7, .86 + dy), (.86, .7 + dy + (.04 if f else 0)), (.9, .74 + dy), (.74, .9 + dy))))
    ex = .5 + dx
    if f == 2:
        det = [('px', DARK, [(ex - .08, .44 + dy), (ex - .05, .44 + dy), (ex + .05, .44 + dy), (ex + .08, .44 + dy)]),
               ('px', INK, [(.08, .4), (.14, .4), (.04, .5), (.12, .5), (.08, .6), (.16, .6)])]
    else:
        det = [('px', DARK, [(ex - .07, .43 + dy), (ex + .07, .43 + dy)]), ('px', '#f29aa0', [(ex, .49 + dy)]),
               ('px', '#ffffff', [(ex - .18, .26 + dy), (ex - .15, .23 + dy)])]
    return parts, det

def hole(f=0):
    parts = [('disk', band(.5, .5, .48, .2, .3, .1, 'back')), ('void', circle(.5, .5, .2)),
             ('disk', band(.5, .5, .48, .2, .3, .1, 'front'))]
    a = f * 2 * math.pi / 3
    sparks = []
    for k in range(3):
        t = a + k * 2 * math.pi / 3
        sparks.append((.5 + .4 * math.cos(t), .5 + .16 * math.sin(t)))
    return parts, [('px', '#fff4d0', sparks), ('ringpx', '#ffd28a', (.5, .5, .2))]

def chilli(f=0):
    pts = []
    for i in range(14):
        u = i / 13
        x = .26 + .5 * u; y = .3 + .5 * u * u + .12 * math.sin(u * math.pi) * 0
        pts.append((x, y - .08 * math.sin(u * math.pi), .13 * (1 - u) + .03))
    return [('red', blob(pts)), ('green', ell(.24, .24, .08, .05)), ('green', rect(.22, .1, .26, .22))], \
           [('px', '#ffd0c8', [(.26, .28), (.3, .3)])]

def duck(f=0):
    sq = f == 1
    by = .66 + (.03 if sq else 0); ry = .17 if sq else .2
    parts = [('duck', ell(.54, by, .34, ry)), ('duck', poly((.8, by - .04), (.94, by - .2), (.88, by + .02))),
             ('duck', circle(.38, .4 + (.04 if sq else 0), .17)),
             ('beak', poly((.2, .42), (.06, .46), (.2, .5)) if not sq else poly((.2, .4), (.04, .36), (.08, .46), (.04, .54), (.2, .52))),
             ('duck', ell(.58, by - .02, .14, .07))]
    det = [('px', DARK, [(.34, .36 + (.04 if sq else 0))])]
    if sq:
        det.append(('px', INK, [(.08, .14), (.1, .2), (.2, .1), (.22, .18), (.32, .1), (.3, .17)]))
    return parts, det

def coffee(f=0):
    return [('ember', rect(.22, .4, .66, .88)), ('ember', band(.66, .62, .16, .16, .09, .09, None)),
            ('brew', ell(.44, .42, .2, .05)), ('cream', rect(.22, .58, .66, .64))], \
           [('px', INK, [(.36, .3), (.38, .24), (.36, .18), (.5, .28), (.52, .22), (.5, .14)])]

def satellite(f=0):
    return [('teal', rect(.04, .36, .32, .6)), ('teal', rect(.68, .36, .96, .6)), ('metal', rect(.32, .46, .68, .5)),
            ('metal', rect(.4, .32, .6, .66)), ('cream', poly((.44, .32), (.56, .32), (.62, .16), (.38, .16))),
            ('ember', rect(.46, .44, .54, .52))], \
           [('line', DARK, [((.18, .36), (.18, .6)), ((.82, .36), (.82, .6)), ((.04, .48), (.32, .48)), ((.68, .48), (.96, .48))]),
            ('px', INK, [(.5, .1)])]

CELLS = [('flashlight', flashlight, 0), ('plane', plane, 0), ('beach ball', beachball, 0), ('cat', cat, 0),
         ('hole', hole, 0), ('chilli', chilli, 0), ('duck', duck, 0), ('coffee', coffee, 0), ('satellite', satellite, 0),
         ('cat-float', cat, 1), ('cat-flee', cat, 2), ('hole-2', hole, 1), ('hole-3', hole, 2), ('duck-squeak', duck, 1)]

def mask_for(shape, N):
    S = N * SS
    im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im)
    k, a = shape
    sc = lambda v: v * S
    if k == 'ellipse': d.ellipse([sc(v) for v in a], fill=255)
    elif k == 'rect': d.rectangle([sc(v) for v in a], fill=255)
    elif k == 'poly': d.polygon([(sc(x), sc(y)) for x, y in a], fill=255)
    elif k == 'pie':
        cx, cy, r, a0, a1 = a
        d.pieslice([sc(cx - r), sc(cy - r), sc(cx + r), sc(cy + r)], a0, a1, fill=255)
    elif k == 'blob':
        for x, y, r in a: d.ellipse([sc(x - r), sc(y - r), sc(x + r), sc(y + r)], fill=255)
    elif k == 'band':
        cx, cy, rx, ry, rx2, ry2, half = a
        d.ellipse([sc(cx - rx), sc(cy - ry), sc(cx + rx), sc(cy + ry)], fill=255)
        if rx2: d.ellipse([sc(cx - rx2), sc(cy - ry2), sc(cx + rx2), sc(cy + ry2)], fill=0)
        if half == 'front': d.rectangle([0, 0, S, sc(cy)], fill=0)
        if half == 'back': d.rectangle([0, sc(cy), S, S], fill=0)
    small = im.resize((N, N), Image.BOX)
    return [[small.getpixel((x, y)) >= 128 for x in range(N)] for y in range(N)]

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

def render(fn, f, N, style):
    parts, det = fn(f)
    grid = [[None] * N for _ in range(N)]   # colour hex
    tone = [[None] * N for _ in range(N)]   # 0 shadow 1 base 2 light (for mono)
    sil = [[False] * N for _ in range(N)]
    pid = [[-1] * N for _ in range(N)]
    for pi, (ramp, shape) in enumerate(parts):
        m = mask_for(shape, N)
        xs = [x for y in range(N) for x in range(N) if m[y][x]]
        ys = [y for y in range(N) for x in range(N) if m[y][x]]
        if not xs: continue
        cx = (min(xs) + max(xs)) / 2; cy = (min(ys) + max(ys)) / 2
        hw = max(1, (max(xs) - min(xs)) / 2); hh = max(1, (max(ys) - min(ys)) / 2)
        for y in range(N):
            for x in range(N):
                if not m[y][x]: continue
                sil[y][x] = True; pid[y][x] = (pi, ramp)
                l = -((x - cx) / hw + (y - cy) / hh) / 2  # +1 top-left lit
                if style == 'flat': t = 1
                elif style == 'shaded':
                    t = 2 if l > .45 else 0 if l < -.35 else 1
                else:  # dither
                    v = (l + 1) / 2 * 2  # 0..2
                    base = int(v); frac = v - base
                    t = min(2, base + (1 if frac * 16 > BAYER[y % 4][x % 4] else 0))
                grid[y][x] = R[ramp][t]; tone[y][x] = t if ramp != 'void' else -1
    # details
    def put(x, y, c, t=3):
        xi, yi = int(x * N), int(y * N)
        if 0 <= xi < N and 0 <= yi < N:
            grid[yi][xi] = c; tone[yi][xi] = t; sil[yi][xi] = True
    for d in det:
        if d[0] == 'px':
            for x, y in d[2]: put(x, y, d[1], -1 if d[1] == DARK else 3)
        elif d[0] == 'line':
            for (x0, y0), (x1, y1) in d[2]:
                n = int(max(abs(x1 - x0), abs(y1 - y0)) * N) + 1
                for i in range(n + 1):
                    u = i / max(1, n); xx = x0 + (x1 - x0) * u; yy = y0 + (y1 - y0) * u
                    xi, yi = int(xx * N), int(yy * N)
                    if 0 <= xi < N and 0 <= yi < N and sil[yi][xi]: grid[yi][xi] = d[1]; tone[yi][xi] = -1
        elif d[0] == 'ringpx':
            cx, cy, r = d[2]
            for y in range(N):
                for x in range(N):
                    dd = math.hypot((x + .5) / N - cx, (y + .5) / N - cy)
                    if abs(dd - r) < .6 / N and (y + .5) / N < cy + .02: grid[y][x] = d[1]; tone[y][x] = 3
    # outline
    out = [[None] * N for _ in range(N)]
    nb = lambda x, y: [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    inside = lambda x, y: 0 <= x < N and 0 <= y < N and sil[y][x]
    if style == 'flat':   # light outline around the silhouette, like the site's line art
        for y in range(N):
            for x in range(N):
                if not sil[y][x] and any(inside(a, b) for a, b in nb(x, y)): out[y][x] = INK
    elif style == 'shaded':  # sel-out: shadow edge below/right, a cream rim light above/left
        for y in range(N):
            for x in range(N):
                if not sil[y][x] or pid[y][x] == -1: continue
                ramp = pid[y][x][1]
                if not inside(x - 1, y) or not inside(x, y - 1): grid[y][x] = R['cream'][2] if ramp != 'void' else R['disk'][2]; tone[y][x] = 'edge'
                elif not inside(x + 1, y) or not inside(x, y + 1): grid[y][x] = R[ramp][0]; tone[y][x] = 'edge'
    return grid, tone, out, sil, pid

def to_images(grid, tone, out, sil, pid, N, style):
    col = Image.new('RGBA', (N, N), (0, 0, 0, 0)); mono = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    ink = hexc(INK) + (255,); dark = hexc(DARK) + (255,)
    for y in range(N):
        for x in range(N):
            if out[y][x]:
                col.putpixel((x, y), hexc(out[y][x]) + (255,)); mono.putpixel((x, y), ink)
            if sil[y][x]:
                col.putpixel((x, y), hexc(grid[y][x]) + (255,))
                t = tone[y][x]
                if t == 'edge' or t == 3: m = ink
                elif t == -1: m = dark
                elif t == 2 and style != 'flat': m = ink if (x + y) % 2 == 0 else dark
                elif t == 1 and style != 'flat' and x % 4 == 0 and y % 4 == 0: m = ink
                else: m = dark
                # lines where one part meets another, so the drawing survives
                p = pid[y][x]
                if p != -1 and t != -1 and any(0 <= a < N and 0 <= b < N and pid[b][a] != -1 and pid[b][a][1] != p[1] and pid[b][a][0] > p[0] for a, b in [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]): m = ink
                mono.putpixel((x, y), m)
    # mono needs an edge in flat/dither styles so it reads as an object
    if style != 'flat':
        for y in range(N):
            for x in range(N):
                if sil[y][x] and any(not (0 <= a < N and 0 <= b < N and sil[b][a]) for a, b in [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]):
                    mono.putpixel((x, y), ink)
    return col, mono

for name, N, style in [('a', 16, 'flat'), ('b', 24, 'shaded'), ('c', 32, 'dither')]:
    sc = Image.new('RGBA', (N * len(CELLS), N), (0, 0, 0, 0)); sm = sc.copy()
    for i, (cn, fn, f) in enumerate(CELLS):
        g, t, o, s, p = render(fn, f, N, style)
        c, m = to_images(g, t, o, s, p, N, style)
        sc.paste(c, (i * N, 0)); sm.paste(m, (i * N, 0))
    sc.save(os.path.join(OUT, f'sheet-{name}-colour.png')); sm.save(os.path.join(OUT, f'sheet-{name}-mono.png'))
    big = Image.new('RGBA', (N * len(CELLS) * 6, N * 2 * 6 + 12), hexc('#0e100e') + (255,))
    big.paste(sc.resize((N * len(CELLS) * 6, N * 6), Image.NEAREST), (0, 0), sc.resize((N * len(CELLS) * 6, N * 6), Image.NEAREST))
    big.paste(sm.resize((N * len(CELLS) * 6, N * 6), Image.NEAREST), (0, N * 6 + 12), sm.resize((N * len(CELLS) * 6, N * 6), Image.NEAREST))
    big.save(os.path.join(OUT, f'preview-{name}.png'))
print('ok', [c[0] for c in CELLS])

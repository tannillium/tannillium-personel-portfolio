# The astro-cat, bigger (40 px) with a 4-frame paddle: legs kick, paws reach, tail sways.
import math
exec(open('gen.py').read().split("for name, N, style in")[0].replace("OUT = sys.argv[1]", "OUT = '.'"))
def leg(x0, y0, ang, ln, w=.055):
    a = math.radians(ang); x1 = x0 + math.sin(a) * ln; y1 = y0 + math.cos(a) * ln
    nx, ny = math.cos(a) * w, -math.sin(a) * w
    return poly((x0 - nx, y0 - ny), (x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny))
def astrocat(f=0):
    ph = f * math.pi / 2
    k1 = 22 * math.sin(ph); k2 = -22 * math.sin(ph)          # hind legs kick in turn
    p1 = .03 * math.cos(ph); p2 = -.03 * math.cos(ph)         # paws paddle
    bob = .015 * math.sin(ph)
    tail = [(.7 + .04 * i, .74 - .05 * i + .03 * math.sin(ph + i * .9) + bob, .035) for i in range(6)]
    parts = [('cat', blob(tail)),
             ('cream', leg(.42, .74 + bob, -10 + k1, .18)), ('cream', leg(.58, .74 + bob, 10 + k2, .18)),
             ('metal', circle(.42 + math.sin(math.radians(-10 + k1)) * .18, .92 + bob, .045)),
             ('metal', circle(.58 + math.sin(math.radians(10 + k2)) * .18, .92 + bob, .045)),
             ('cream', ell(.5, .68 + bob, .17, .14)),
             ('cream', leg(.36, .6 + bob, 40, .1 + p1, .045)), ('cream', leg(.64, .6 + bob, -40, .1 + p2, .045)),
             ('cat', circle(.29 + p1, .69 + bob, .04)), ('cat', circle(.71 - p2, .69 + bob, .04)),
             ('metal', rect(.36, .5 + bob, .64, .55 + bob)),
             ('glass', circle(.5, .32 + bob, .24)),
             ('cat', poly((.35, .3 + bob), (.37, .14 + bob), (.46, .24 + bob))),
             ('cat', poly((.65, .3 + bob), (.63, .14 + bob), (.54, .24 + bob))),
             ('cat', ell(.5, .34 + bob, .16, .135)),
             ('ember', rect(.45, .64 + bob, .55, .69 + bob))]
    det = [('px', DARK, [(.44, .33 + bob), (.56, .33 + bob)]), ('px', '#f29aa0', [(.5, .38 + bob)]),
           ('px', '#ffffff', [(.34, .2 + bob), (.37, .17 + bob), (.32, .24 + bob)])]
    return parts, det
N = 40
sc = Image.new('RGBA', (N * 4, N), (0, 0, 0, 0)); sm = sc.copy()
for i in range(4):
    g, t, o, s, p = render(astrocat, i, N, 'dither')
    c, m = to_images(g, t, o, s, p, N, 'dither')
    sc.paste(c, (i * N, 0)); sm.paste(m, (i * N, 0))
sc.save('cat-colour.png'); sm.save('cat-mono.png')
r = sc.resize((N * 4 * 6, N * 6), Image.NEAREST)
big = Image.new('RGBA', r.size, hexc('#0e100e') + (255,)); big.paste(r, (0, 0), r); big.save('preview-cat.png')

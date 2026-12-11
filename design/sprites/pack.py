# The backpack: closed, open (flap up, things peeking out), drop target (glowing).
import sys
exec(open('gen.py').read().split("for name, N, style in")[0].replace("OUT = sys.argv[1]", "OUT = '.'"))
R['pack'] = ['#6b3a2a', '#b8634a', '#e39a7a']
R['strap'] = ['#3e2a20', '#6e4a36', '#9a6e52']
def pack(f=0):
    parts = [('strap', rect(.16, .36, .24, .8)), ('strap', rect(.76, .36, .84, .8)),
             ('pack', poly((.24, .3), (.76, .3), (.82, .9), (.18, .9))),
             ('ochre', rect(.32, .6, .68, .84)), ('strap', rect(.32, .6, .68, .64))]
    det = [('px', '#f3d9a0', [(.5, .72)])]
    if f == 0:
        parts += [('pack', poly((.22, .3), (.78, .3), (.74, .52), (.26, .52))), ('strap', band(.5, .3, .14, .16, .08, .1, 'back')),
                  ('ochre', rect(.46, .44, .54, .54))]
    else:
        # flap thrown back; things peeking out
        parts += [('pack', poly((.24, .3), (.76, .3), (.7, .12), (.3, .12))), ('brew', rect(.26, .3, .74, .38)),
                  ('ochre', circle(.42, .3, .07)), ('red', ell(.6, .28, .08, .04)), ('duck', circle(.5, .24, .06))]
    if f == 2:
        det.append(('px', '#fff4d0', [(.08, .2), (.92, .24), (.1, .7), (.92, .66), (.5, .02)]))
    return parts, det
N = 32
sc = Image.new('RGBA', (N * 3, N), (0, 0, 0, 0)); sm = sc.copy()
for i in range(3):
    g, t, o, s, p = render(pack, i, N, 'dither')
    c, m = to_images(g, t, o, s, p, N, 'dither')
    sc.paste(c, (i * N, 0)); sm.paste(m, (i * N, 0))
sc.save('pack-colour.png'); sm.save('pack-mono.png')
big = Image.new('RGBA', (N * 3 * 6, N * 12 + 12), hexc('#0e100e') + (255,))
for row, im in enumerate((sc, sm)):
    r = im.resize((N * 3 * 6, N * 6), Image.NEAREST); big.paste(r, (0, row * (N * 6 + 12)), r)
big.save('preview-pack.png')

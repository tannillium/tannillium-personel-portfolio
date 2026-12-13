# A later object, the game controller, drawn with the same renderer as the
# rest (32 px, dithered) and appended to the site's sheets as cell 10.
# Re-running rebuilds that cell only.
#
#     cd design/sprites && python3 extra.py
import sys
exec(open('gen.py').read().split("for name, N, style in")[0].replace("OUT = sys.argv[1]", "OUT = '.'"))

def controller(f=0):
    return [('teal', ell(.24, .66, .14, .16)), ('teal', ell(.76, .66, .14, .16)),
            ('teal', rect(.2, .38, .8, .66)), ('teal', ell(.5, .4, .3, .06)),
            ('brew', rect(.17, .5, .37, .56)), ('brew', rect(.24, .43, .3, .63)),
            ('ember', circle(.7, .46, .05)), ('green', circle(.6, .56, .05)),
            ('cream', rect(.44, .46, .5, .49))], \
           [('px', INK, [(.7, .44)])]


N = 32
PUB = '../../public/sprites'
for kind in ('colour', 'mono'):
    path = f'{PUB}/objects-{kind}.png'
    old = Image.open(path).convert('RGBA').crop((0, 0, 10 * N, N))
    sheet = Image.new('RGBA', (11 * N, N), (0, 0, 0, 0))
    sheet.paste(old, (0, 0))
    for i, fn in enumerate((controller,)):
        g, t, o, s, p = render(fn, 0, N, 'dither')
        c, m = to_images(g, t, o, s, p, N, 'dither')
        sheet.paste(c if kind == 'colour' else m, ((10 + i) * N, 0))
    sheet.save(path)
prev = Image.new('RGBA', (11 * N * 6, N * 12 + 12), hexc('#0e100e') + (255,))
for row, kind in enumerate(('colour', 'mono')):
    im = Image.open(f'{PUB}/objects-{kind}.png').resize((11 * N * 6, N * 6), Image.NEAREST)
    prev.paste(im, (0, row * (N * 6 + 12)), im)
prev.save('/private/tmp/claude-501/s/710050688446/scratchpad/objects-preview.png')
print('ok')

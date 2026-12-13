# The white hole: the black hole turned inside out, shown while it is open and
# giving back what it swallowed. Same shape and 3 spin frames as hole-*.png.
#
#     cd design/sprites && python3 whitehole.py
import sys
exec(open('gen.py').read().split("for name, N, style in")[0].replace("OUT = sys.argv[1]", "OUT = '.'"))
R['wdisk'] = ['#7fa9c6', '#cfe6f2', '#ffffff']
R['wcore'] = ['#fff6c8', '#ffffff', '#ffffff']

def whitehole(f=0):
    parts = [('wdisk', band(.5, .5, .48, .2, .3, .1, 'back')), ('wcore', circle(.5, .5, .2)),
             ('wdisk', band(.5, .5, .48, .2, .3, .1, 'front'))]
    a = -f * 2 * math.pi / 3  # spins the other way
    sparks = [(.5 + .44 * math.cos(a + k * 2 * math.pi / 3), .5 + .18 * math.sin(a + k * 2 * math.pi / 3)) for k in range(3)]
    return parts, [('px', '#ffffff', sparks), ('ringpx', '#a9d3dc', (.5, .5, .2))]

N = 32
PUB = '../../public/sprites'
sc = Image.new('RGBA', (N * 3, N), (0, 0, 0, 0)); sm = sc.copy()
for i in range(3):
    g, t, o, s, p = render(whitehole, i, N, 'dither')
    c, m = to_images(g, t, o, s, p, N, 'dither')
    sc.paste(c, (i * N, 0)); sm.paste(m, (i * N, 0))
sc.save(f'{PUB}/whitehole-colour.png'); sm.save(f'{PUB}/whitehole-mono.png')
prev = Image.new('RGBA', (N * 6 * 6, N * 6 + 12), hexc('#0e100e') + (255,))
for col, name in enumerate(('hole-colour', 'whitehole-colour')):
    im = Image.open(f'{PUB}/{name}.png').resize((N * 3 * 6, N * 6), Image.NEAREST)
    prev.paste(im, (col * N * 3 * 6, 0), im)
prev.save('/private/tmp/claude-501/s/710050688446/scratchpad/whitehole-preview.png')
print('ok')

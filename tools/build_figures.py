"""Draws the people of the scenes: flat, geometric and without faces, so that nobody real is shown. Writes assets/things/fig-*.svg."""
import pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets/things'
SKIN = ['#B97A50', '#93592F', '#6F4124', '#C98D62']
def p(d, c, more=''): return f'<path fill="{c}" d="{d}" {more}/>'
def l(d, c, w=2, more=''): return f'<path fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" d="{d}" {more}/>'
def e(x, y, a, b, c): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{c}"/>'
def save(name, w, h, body): (OUT / f'fig-{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w*2}" height="{h*2}">{body}</svg>'); print(name, round(w / h, 3))
def robe(c, dark, hem=292, wide=44):  # body of a standing figure around x = 70, shoulders at 78
    return p(f'M50 76Q70 66 90 76Q102 86 {70+wide-6} 180L{70+wide} {hem}Q70 {hem+7} {70-wide} {hem}L{70-wide+6} 180Q38 86 50 76Z', c) + p(f'M78 71Q102 84 {70+wide-6} 180L{70+wide} {hem}Q{70+wide*.6} {hem+4} {70+wide*.3} {hem+4}Q92 190 78 71Z', dark)
def sleeve(c, dark, skin, left=True, hand=(46, 168)):
    x, y = hand
    s = p(f'M50 77Q34 92 {x-14} {y-20}L{x+12} {y-6}Q58 130 62 92Z', c) if left else p(f'M90 77Q106 92 {x+14} {y-20}L{x-12} {y-6}Q82 130 78 92Z', dark)
    return e(x, y - 8, 6.5, 8, skin) + s
def feet(c='#E8B23A'): return p('M46 290q-6 10 12 11h8l-1-12z', c) + p('M94 290q6 10-12 11h-8l1-12z', c)
def head(skin, y=48): return p(f'M63 {y+10}h14v20h-14z', skin) + e(70, y, 14.5, 18, skin) + p(f'M72 {y-18}a14.5 18 0 0 1 0 36q8-18 0-36z', '#1A0E08', 'fill-opacity=".14"')
def beard(c, y=48): return p(f'M56 {y+3}Q58 {y+27} 70 {y+30}Q82 {y+27} 84 {y+3}Q78 {y+13} 70 {y+12}Q62 {y+13} 56 {y+3}Z', c)
def turban(c, dark, y=48, tail=''): return p(f'M52 {y-3}Q46 {y-30} 70 {y-32}Q95 {y-30} 88 {y-3}Q70 {y-13} 52 {y-3}Z', c) + l(f'M53 {y-12}Q72 {y-28} 88 {y-20}M52 {y-5}Q70 {y-20} 89 {y-10}M60 {y-27}Q76 {y-24} 88 {y-6}', dark, 2) + tail
def tiles(x, y, n, c, step=11): return ''.join(p(f'M{x+i*step} {y}l4 4-4 4-4-4z', c) for i in range(n))

# Man in a white djellaba, hood up
s = SKIN[0]
save('djellaba', 140, 304, feet() + robe('#F5EFE2', '#D8CDB9') + l('M70 88V288', '#C2B49A', 2) + tiles(70, 96, 1, '#B99B5E') + ''.join(tiles(70, y, 1, '#B99B5E') for y in range(110, 190, 14))
     + e(70, 50, 15, 19, s) + beard('#EDE7DC', 50) + p('M70 6Q40 26 44 66Q50 84 70 86Q90 84 96 66Q100 26 70 6ZM70 28Q86 32 85 52Q84 74 70 79Q56 74 55 52Q54 32 70 28Z', '#EDE4D3', 'fill-rule="evenodd"') + p('M70 6Q100 26 96 66Q90 84 70 86V79Q84 74 85 52Q86 32 70 28Z', '#CFC2AB')
     + sleeve('#F5EFE2', '#D8CDB9', s) + sleeve('#F5EFE2', '#D8CDB9', s, False, (94, 168)))
# Shepherd: brown cloak, straw hat, staff
s = SKIN[3]
save('shepherd', 150, 304, l('M126 60V300M126 60q0-16 12-14', '#6B4324', 5) + feet('#5B3A22') + robe('#E9DCC2', '#CDBB98', 292, 36) + ''.join(l(f'M{x} 84L{x-(70-x)*.35:.0f} 286', '#A9825A', 2) for x in (58, 64, 70, 76, 82))
     + p('M50 74Q26 96 20 280Q34 290 46 284Q50 160 62 84Z', '#7A5133') + p('M90 74Q114 96 120 280Q106 290 94 284Q90 160 78 84Z', '#5E3C24') + head(s) + beard('#D9CFC0') + p('M34 42Q70 20 106 42Q70 54 34 42Z', '#D9B36C') + p('M52 38Q54 12 70 12Q86 12 88 38Q70 46 52 38Z', '#E7C685') + l('M52 36Q70 45 88 36', '#A83728', 4) + e(124, 150, 7, 9, s) + p('M94 80Q112 100 120 142L108 156Q90 130 84 96Z', '#5E3C24'))
# Woman in a green kaftan with a gold belt
s = SKIN[3]
save('kaftan', 140, 304, feet('#C9962F') + robe('#1F7A5A', '#155741', 292, 50) + p('M64 74h12l2 214H62z', '#2C9671') + l('M64 78L62 288M76 78L78 288', '#E3B23C', 2.5) + ''.join(tiles(70, y, 1, '#E3B23C') for y in range(84, 140, 12)) + ''.join(tiles(70, y, 1, '#E3B23C') for y in range(172, 285, 15)) + l('M22 284Q70 296 118 284', '#E3B23C', 4)
     + head(s) + p('M70 20Q42 22 46 60Q48 88 34 104Q58 98 60 74Q52 40 70 34Q88 40 80 74Q82 98 106 104Q92 88 94 60Q98 22 70 20Z', '#E07A22') + p('M70 20Q98 22 94 60Q92 88 106 104Q82 98 80 74Q88 40 70 34Z', '#B95C14')
     + sleeve('#1F7A5A', '#155741', s, True, (52, 164)) + sleeve('#1F7A5A', '#155741', s, False, (88, 164)) + p('M44 146q26 10 52 0v13q-26 10-52 0z', '#E3B23C') + p('M70 147l7 7-7 7-7-7z', '#A83728'))
# Amazigh woman: striped shawl, headband with silver
s = SKIN[0]
save('amazigh', 140, 304, feet('#A83728') + robe('#A83728', '#7E2417', 292, 48) + ''.join(l(f'M{24+i*1.5:.0f} {276-i*22}Q70 {286-i*22} {116-i*1.5:.0f} {276-i*22}', c, 5) for i, c in enumerate(['#F4E6D2', '#E07A22', '#0D243E', '#F4E6D2']))
     + head(s) + p('M70 18Q40 20 44 64Q46 92 40 118Q62 104 60 72Q52 42 70 36Q88 42 80 72Q78 104 100 118Q94 92 96 64Q100 20 70 18Z', '#0D243E') + p('M70 18Q100 20 96 64Q94 92 100 118Q78 104 80 72Q88 42 70 36Z', '#07172B') + l('M52 36Q70 28 88 36', '#E07A22', 6) + ''.join(e(x, y, 3, 3, '#DDE3E8') for x, y in ((54, 38), (62, 35), (70, 34), (78, 35), (86, 38)))
     + l('M52 84Q70 112 88 84', '#DDE3E8', 3) + ''.join(p(f'M{x} {y}l5 6-5 6-5-6z', '#DDE3E8') for x, y in ((58, 94), (70, 100), (82, 94))) + l('M56 80Q70 98 84 80', '#E07A22', 4)
     + sleeve('#A83728', '#7E2417', s, True, (54, 170)) + sleeve('#A83728', '#7E2417', s, False, (86, 170)) + p('M42 164h56l-7 32q-21 7-42 0z', '#D9B36C') + l('M44 174Q70 182 96 174M47 186Q70 194 93 186', '#A9793A', 2.5) + e(70, 163, 27, 6, '#7A4C22') + ''.join(e(x, y, 6, 6, c) for x, y, c in ((56, 159, '#E07A22'), (69, 157, '#F2A03D'), (82, 159, '#E07A22'))))
# Woman of the Rif: wide hat with pompoms, striped cloth
s = SKIN[3]
hat = p('M12 44Q70 14 128 44Q70 64 12 44Z', '#E7C685') + p('M46 36Q50 6 70 6Q90 6 94 36Q70 46 46 36Z', '#D9B36C') + l('M46 35Q70 45 94 35', '#0D243E', 5) + ''.join(e(x, y, 7, 7, c) for x, y, c in ((14, 46, '#A83728'), (34, 54, '#0D243E'), (106, 54, '#0D243E'), (126, 46, '#A83728'), (70, 6, '#A83728')))
save('jebala', 140, 304, feet('#A83728') + robe('#F4E6D2', '#D9C6A6', 292, 44) + p('M38 156Q70 168 102 156L113 288Q70 300 27 288Z', '#A83728') + ''.join(l(f'M{x} 162L{x+(x-70)*.32:.0f} 291', '#FBF6EE', 4) for x in (44, 53, 62, 70, 78, 87, 96))
     + head(s, 54) + p('M52 46Q48 76 56 92Q70 100 84 92Q92 76 88 46Q86 78 70 80Q54 78 52 46Z', '#E07A22') + hat + sleeve('#F4E6D2', '#D9C6A6', s, True, (44, 170)) + sleeve('#F4E6D2', '#D9C6A6', s, False, (96, 170)))
# Gnawa musician with iron castanets
s = SKIN[2]
q = lambda x, y: e(x, y - 7, 7, 8, '#9AA3AB') + e(x, y + 9, 7, 8, '#7C868F') + l(f'M{x} {y-6}V{y+9}', '#59636C', 3)
save('gnawa', 150, 304, feet() + robe('#2456A6', '#183C78', 292, 44) + l('M50 92L100 170M90 92L40 170', '#A83728', 5) + ''.join(e(50 + i * 10, 92 + i * 15.6, 2.6, 3.4, '#FBF6EE') + e(90 - i * 10, 92 + i * 15.6, 2.6, 3.4, '#FBF6EE') for i in range(6)) + l('M27 280Q70 292 113 280', '#E3B23C', 5)
     + head(s) + p('M53 40Q53 16 70 14Q87 16 87 40Q70 32 53 40Z', '#A83728') + ''.join(e(x, y, 2.6, 3.4, '#FBF6EE') for x, y in ((57, 34), (66, 30), (75, 30), (83, 34), (62, 23), (78, 23))) + l('M70 14Q98 2 108 26', '#0D243E', 3) + e(109, 30, 4, 7, '#0D243E')
     + e(26, 108, 7, 8, s) + p('M52 78Q36 100 20 118L36 130Q58 124 62 94Z', '#2456A6') + q(24, 98) + e(118, 96, 7, 8, s) + p('M88 78Q106 88 112 106L124 118Q92 136 78 94Z', '#183C78') + q(122, 86))
# Drummer in white
s = SKIN[1]
save('drummer', 150, 304, feet() + robe('#FBF6EE', '#DBD0BD') + l('M52 82L104 176', '#A83728', 5) + head(s) + turban('#FBF6EE', '#CDBFA6') + e(66, 184, 34, 32, '#A83728') + e(60, 184, 31, 31, '#EFDDBB') + e(60, 184, 24, 24, '#F9EFD9') + ''.join(l(f'M{88+a} {158+b}l8 {c}', '#F2A03D', 3) for a, b, c in ((-2, 2, 6), (4, 14, 4), (5, 28, 0), (3, 42, -4)))
     + sleeve('#FBF6EE', '#DBD0BD', s, True, (38, 158)) + l('M38 150L62 178', '#6B4324', 4) + sleeve('#FBF6EE', '#DBD0BD', s, False, (104, 166)) + l('M104 158L78 194', '#6B4324', 4))
# Man of the Sahara in a wide blue daraa and a dark turban
s = SKIN[1]
save('sahrawi', 170, 304, '<g transform="translate(15)">' + feet('#5B3A22') + p('M48 76Q70 66 92 76Q136 120 140 214Q120 240 114 292Q70 300 26 292Q20 240 0 214Q4 120 48 76Z', '#5DA9DD') + p('M78 71Q136 110 140 214Q120 240 114 292Q98 296 84 296Q104 180 78 71Z', '#3C82B8') + p('M58 78h24l-4 48H62z', '#E3B23C') + l('M62 84h16M62 94h16M63 104h14M63 114h14', '#A9752A', 2) + l('M46 110Q34 180 40 284M96 110Q108 180 100 284', '#2F6E9F', 2) + head(s) + p('M54 52Q52 84 70 88Q88 84 86 52Q70 64 54 52Z', '#0D243E') + turban('#0D243E', '#33557C', 48, p('M84 60Q100 80 96 124Q88 120 84 92Z', '#0D243E')) + '</g>')
# Seated: legs folded under the robe
def seated(c, dark, skin, top, extra=''):
    return p('M12 190Q14 150 50 140L128 138Q172 150 172 190Q92 206 12 190Z', dark) + p('M62 78Q88 66 114 78Q136 104 134 166Q88 184 44 166Q42 104 62 78Z', c) + p('M96 71Q130 84 134 166Q116 176 100 176Q114 120 96 71Z', dark) + p('M16 188Q30 160 88 166Q150 160 168 188Q92 204 16 188Z', c) + f'<g transform="translate(18 2)">{head(skin)}{top}</g>' + extra
glass = lambda x, y: p(f'M{x-8} {y-18}h16l-3 22h-10z', '#F2A03D') + p(f'M{x-8} {y-18}h16l-.8 6h-14.400z', '#FBF6EE') + l(f'M{x-2} {y-20}q-4-7 1-12M{x+3} {y-20}q4-6 0-11', '#2F7559', 2.5)
s = SKIN[0]
save('tea', 200, 204, seated('#7A4A2C', '#5A331C', s, beard('#EDE7DC') + p('M54 40Q54 20 70 18Q86 20 86 40Q70 34 54 40Z', '#FBF6EE'), p('M112 84Q132 104 152 128L142 142Q112 134 100 108Z', '#5A331C') + e(152, 134, 8, 7, s) + glass(160, 134)))
s = SKIN[1]
save('desert', 200, 204, seated('#1F4E8C', '#143765', s, p('M54 50Q52 84 70 88Q88 84 86 50Q70 62 54 50Z', '#2E6FBF') + turban('#2E6FBF', '#7FB0E6', 48, p('M56 62Q40 84 44 122Q54 116 58 92Z', '#2E6FBF')), p('M66 84Q48 104 36 130L48 142Q72 132 80 108Z', '#1F4E8C') + e(40, 136, 8, 7, s) + p('M112 84Q132 104 152 128L142 142Q112 134 100 108Z', '#143765') + e(152, 134, 8, 7, s) + glass(160, 134)))
# A bottle of argan oil, without any brand
save('argan', 80, 200, p('M30 26h20v34q18 10 18 36v88q0 12-10 12H22q-10 0-10-12V96q0-26 18-36z', '#E8A32C') + p('M50 26v34q18 10 18 36v88q0 12-10 12H46q8-60 2-110-4-26-4-60z', '#C27A14') + p('M28 6h24v24H28z', '#D9B36C') + p('M42 6h10v24H42z', '#A9793A') + l('M28 34h24', '#6B4324', 4)
     + p('M20 112Q20 100 30 98Q36 90 40 86Q44 90 50 98Q60 100 60 112V170H20Z', '#FBF6EE') + p('M40 106l6 6h8v8l6 6-6 6v8h-8l-6 6-6-6h-8v-8l-6-6 6-6v-8h8z', '#2F7559', 'transform="translate(8 25.200) scale(.8)"') + e(40, 126, 5, 8, '#F2A03D') + l('M28 160h24', '#A83728', 3))

"""python3 hear_map.py W OUT.html: a stand-alone page: the travel times from Göttingen to hear. Every 81st tile, "Overall", Monday-Thursday."""
from common import *
import base64
i = int(np.flatnonzero(P == 415836)[0]); v = field('wf')[i].astype('f4') @ WEIGHTS['overall'].astype('f4'); b = open(S + '/in/tiles.bin', 'rb').read(); o = {}
for e in range(2): at = 64 + 40 * e; c, off = struct.unpack_from('<II', b, at + 28); o[b[at:at + 24].rstrip(b'\0').decode()] = np.frombuffer(b, '<i4', c, off)[::81] / 1e7
y, x = o['latitude_e7'], o['longitude_e7']; rec = np.stack([(x - 5.8) / 9.4 * 60000, (y - 47.2) / 7.95 * 60000, v]).round().clip(0, 65535).astype('<u2').T
open(sys.argv[2], 'w').write(open(__file__.replace('hear_map.py', 'hear_map_template.html')).read().replace('@DATA@', base64.b64encode(rec.tobytes()).decode()))

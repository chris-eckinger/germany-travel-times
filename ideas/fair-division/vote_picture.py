# The picture vote.png: three people, three cities, and voting goes round in a circle.   python3 vote_picture.py   (numbers from vote_example.py)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
ink, soft, line, ground = '#0b0b0b', '#52514e', '#d9d8d3', '#fcfcfb'
who = ('Hamburg', 'Köln', 'München'); col = ('#2a78d6', '#1baa7b', '#eb6834'); mark = ('o', 's', '^')
t = {'Berlin': (133, 364, 271), 'Dortmund': (222, 95, 380), 'Nürnberg': (312, 264, 91)}
hm = lambda m: f'{round(m)//60}:{round(m)%60:02d} h'
plt.rcParams.update({'font.family': 'DejaVu Sans', 'text.color': ink})
fig, (a, b) = plt.subplots(2, 1, figsize=(8, 7.6), height_ratios=(1.25, 1), facecolor=ground)
fig.text(.05, .955, 'Where shall we meet? Voting does not settle it', fontsize=16, weight='bold'); fig.text(.05, .92, 'Three friends, three proposals. Travel times from each home, average on Monday to Thursday.', fontsize=10, color=soft)
for i, (c, v) in enumerate(t.items()):
    y = 2 - i; a.plot((min(v), max(v)), (y, y), color=line, lw=2, zorder=1)
    for k in range(3): a.plot(v[k], y, mark[k], ms=11, color=col[k], mec=ground, mew=2, zorder=3); a.text(v[k], y + .2, hm(v[k]), ha='center', fontsize=9, color=soft)
    m = sum(v) / 3; a.plot((m, m), (y - .2, y + .12), color=ink, lw=2, zorder=2); a.text(m, y - .4, f'average {hm(m)}', ha='center', fontsize=9)
    a.text(-2, y, c, ha='left', va='center', fontsize=12, weight='bold')
for k in range(3): a.plot([], [], mark[k], ms=9, color=col[k], label='from ' + who[k])
a.legend(loc='upper center', bbox_to_anchor=(.5, 1.13), ncol=3, frameon=False, fontsize=10); a.set(xlim=(-2, 400), ylim=(-.6, 2.6)); a.axis('off')
b.axis('off'); b.set(xlim=(0, 1), ylim=(0, 1)); b.text(0, .97, 'Everybody votes for the shorter trip. Every vote ends 2 to 1:', fontsize=11, weight='bold')
for i, (w, l, yes) in enumerate((('Berlin', 'Dortmund', (0, 2)), ('Dortmund', 'Nürnberg', (0, 1)), ('Nürnberg', 'Berlin', (1, 2)))):
    y = .78 - i * .18; b.text(0, y, f'{w} beats {l}', fontsize=12, va='center'); b.text(.45, y, 'with the votes of', fontsize=10, color=soft, va='center')
    for j, k in enumerate(yes): b.plot(.68 + j * .16, y, mark[k], ms=9, color=col[k]); b.text(.70 + j * .16, y, who[k], fontsize=10, va='center')
b.text(0, .2, 'So the city that is proposed last wins.', fontsize=12, weight='bold', va='center'); b.text(0, .06, 'A vote only counts who is quicker, not by how much. The average counts the minutes.', fontsize=10, color=soft, va='center')
fig.subplots_adjust(left=.05, right=.97, top=.84, bottom=.03, hspace=.05); b.set_position([.05, .03, .92, .36]); a.set_position([.05, .42, .92, .42]); fig.savefig('vote.png', dpi=150, facecolor=ground)

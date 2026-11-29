import gzip, re, subprocess, sys, json, os, functools
LX = sys.argv[1]
pk = {}   # name -> stanza (best version)
prov = {}
def cmpv(a, b):
    if a == b: return 0
    return -1 if subprocess.run(['dpkg','--compare-versions',a,'lt',b]).returncode == 0 else 1
for f in sorted(os.listdir(LX)):
    if not f.startswith('P_'): continue
    for st in gzip.open(os.path.join(LX,f),'rt',errors='replace').read().split('\n\n'):
        d = {}
        for line in st.split('\n'):
            m = re.match(r'^([\w-]+): (.*)$', line)
            if m: d[m.group(1)] = m.group(2)
        if 'Package' not in d: continue
        n = d['Package']
        if n not in pk or cmpv(pk[n]['Version'], d['Version']) < 0: pk[n] = d
for n, d in pk.items():
    for p in d.get('Provides','').split(','):
        p = p.strip().split(' ')[0]
        if p: prov.setdefault(p, n)
SKIP = set('debconf debconf-2.0 perl-base dpkg install-info lsb-base sensible-utils libc-bin multiarch-support gcc-8-base gcc-6-base libgcc1 tzdata readline-common ucf'.split())
def deps(n):
    d = pk[n]; out = []
    for field in ('Pre-Depends','Depends'):
        for alt in d.get(field,'').split(','):
            alt = alt.strip()
            if not alt: continue
            for a in alt.split('|'):
                a = a.strip().split(' ')[0].split(':')[0]
                if a in SKIP: out.append(None); break
                if a in pk: out.append(a); break
                if a in prov: out.append(prov[a]); break
            else:
                print('UNRESOLVED', n, alt, file=sys.stderr)
    return [x for x in out if x]
def closure(roots, have=()):
    seen = []; have = set(have)
    def go(n):
        if n in have or n in seen or n in SKIP: return
        seen.append(n)
        for x in deps(n): go(x)
    for r in roots: go(r)
    return seen
cfg = json.load(open(sys.argv[2]))
base = closure(cfg['base'])
res = {'base': [(n, pk[n]['Filename'], int(pk[n]['Size'])) for n in base], 'repo': {}}
for r in cfg['repo']:
    roots = {'tcc': ['tcc', 'libc6-dev'], 'python3': ['python3.6-minimal', 'libpython3.6-stdlib']}.get(r, [r])
    c = closure(roots, base)
    res['repo'][r] = [(n, pk[n]['Filename'], int(pk[n]['Size'])) for n in c]
res['desc'] = {r: pk[r].get('Description','') for r in cfg['repo'] if r in pk}
json.dump(res, open(sys.argv[3],'w'), indent=1)
print('base', len(base), sum(x[2] for x in res['base'])//1024, 'KB')
for r, l in res['repo'].items(): print(r, [x[0] for x in l], sum(x[2] for x in l)//1024, 'KB')

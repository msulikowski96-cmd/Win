#!/bin/bash
set -e
B=$(pwd); R=$B/rootfs; rm -rf $R repo; mkdir -p $R repo
for d in $(python3 -c "import json,os;print(' '.join(os.path.basename(x[1]) for x in json.load(open('plan.json'))['base']))"); do dpkg-deb -x debs/$d $R; done
# repo tarballs: one per installable program, containing its closure
python3 - <<'PY'
import json, os, subprocess, shutil
p = json.load(open('plan.json'))
for name, items in p['repo'].items():
    t = 'tmp_' + name; shutil.rmtree(t, ignore_errors=True); os.makedirs(t)
    for n, f, s in items: subprocess.run(['dpkg-deb', '-x', 'debs/' + os.path.basename(f), t], check=True)
    for junk in ['usr/share/doc', 'usr/share/man', 'usr/share/info', 'usr/share/lintian', 'usr/share/locale', 'usr/share/menu', 'usr/share/applications', 'usr/share/pixmaps', 'usr/share/icons']:
        shutil.rmtree(os.path.join(t, junk), ignore_errors=True)
    for dp, dn, fn in list(os.walk(t)):
        for d in list(dn):
            if d in ('test', 'tests', 'idle_test') and 'python3' in dp: shutil.rmtree(os.path.join(dp, d)); dn.remove(d)
    if name == 'python3':
        os.symlink('python3.6', t + '/usr/bin/python3'); os.symlink('python3.6', t + '/usr/bin/python')
    subprocess.run(['tar', 'czf', '../repo/%s.tar.gz' % name, '--owner=0', '--group=0', '.'], cwd=t, check=True)
    shutil.rmtree(t)
desc = {}
for n, d in p['desc'].items(): desc[n] = d
PL = {'python3': 'język programowania Python 3.6', 'lua5.3': 'język programowania Lua', 'tcc': 'kompilator języka C (Tiny C Compiler)', 'htop': 'podgląd procesów i pamięci', 'sqlite3': 'baza danych SQLite',
      'figlet': 'duże napisy z liter ASCII', 'cmatrix': 'efekt „Matrixa” w terminalu', 'bc': 'kalkulator dowolnej precyzji', 'sl': 'parowóz jadący przez ekran',
      'tree': 'drzewo katalogów', 'jq': 'przetwarzanie danych JSON', 'vim-tiny': 'edytor tekstu Vim', 'ncdu': 'analiza zajętego miejsca na dysku', 'nethack-console': 'klasyczna gra roguelike NetHack'}
with open('repo/INDEX', 'w') as f:
    for n in p['repo']: f.write('%s\t%d\t%s\n' % (n, os.path.getsize('repo/%s.tar.gz' % n) // 1024, PL.get(n, desc.get(n, ''))))
PY
mkdir -p $R/var/cache $R/var/lib/apt
ln -s /mnt/host/repo $R/var/cache/apt
# 9p host filesystem: lazily loaded repo + upload folder
rm -rf fsroot fsout && mkdir -p fsroot/repo fsroot/pliki fsout
cp repo/* fsroot/repo/
printf 'Ten folder jest wspólny dla Linuxa i WebOS.\nPliki wgrane przyciskiem "Wgraj plik" pojawiają się tutaj.\n' > fsroot/pliki/CZYTAJ_MNIE.txt
python3 v86/fs2json.py --out fs.json fsroot
python3 v86/copy-to-sha256.py fsroot fsout
# trim
rm -rf $R/usr/share/doc $R/usr/share/man $R/usr/share/info $R/usr/share/lintian $R/usr/share/locale $R/usr/share/doc-base $R/usr/share/bug $R/usr/share/menu
[ -d $R/usr/lib/python3.6 ] && find $R/usr/lib/python3.6 -depth -type d \( -name test -o -name tests -o -name idle_test \) -exec rm -rf {} + 2>/dev/null || true
rm -rf $R/usr/lib/i386-linux-gnu/gconv
# dirs
mkdir -p $R/proc $R/sys $R/dev $R/tmp $R/root $R/mnt/host $R/etc $R/sbin $R/usr/bin $R/usr/sbin $R/run $R/var/log $R/lib/modules
chmod 1777 $R/tmp
ln -sf /proc/mounts $R/etc/mtab
ln -s /mnt/host/pliki $R/mnt/pliki 2>/dev/null || true
# modules
K=kx/lib/modules/4.15.0-213-generic/kernel
for m in fs/fscache/fscache.ko net/9p/9pnet.ko net/9p/9pnet_virtio.ko fs/9p/9p.ko; do cp $K/$m $R/lib/modules/; done
cp -a files/. $R/
chmod +x $R/init $R/etc/rcS $R/usr/bin/apt $R/usr/bin/witaj
cd $R && find . -print0 | cpio --null -o -H newc --owner=0:0 --quiet | gzip -9 > $B/initrd.gz
cd $B && cp kx/boot/vmlinuz-4.15.0-213-generic vmlinuz
ls -la initrd.gz vmlinuz repo/INDEX; du -sh $R

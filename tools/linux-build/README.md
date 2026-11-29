# Budowanie obrazu Linuxa dla WebOS

Te skrypty tworzą pliki w folderze `linux/` z oficjalnych pakietów Ubuntu 18.04 (i386).
Potrzebne: Linux z `python3`, `dpkg-deb`, `cpio`, `curl` i dostępem do `archive.ubuntu.com`.

1. Pobierz listy pakietów do folderu `lx/`:
   `for c in main universe; do for d in bionic bionic-updates bionic-security; do curl -s http://archive.ubuntu.com/ubuntu/dists/$d/$c/binary-i386/Packages.gz -o lx/P_${d}_$c.gz; done; done`
2. Wybierz programy w `pkgs.json` (`base` trafia do obrazu startowego, `repo` do `apt install`).
3. `python3 resolve.py lx pkgs.json plan.json` rozwiązuje zależności.
4. Pobierz pakiety z `plan.json` do `debs/` oraz `linux-image-4.15.0-213-generic` i `linux-modules-4.15.0-213-generic`
   (rozpakuj oba do `kx/` poleceniem `dpkg-deb -x`).
5. Skopiuj `fs2json.py` i `copy-to-sha256.py` z repozytorium v86 (`tools/`) do `v86/`.
6. `./mkroot.sh` tworzy `vmlinuz`, `initrd.gz`, `fs.json` i `fsout/`. Skopiuj je do `linux/` jako
   `vmlinuz.bin`, `initrd.img`, `fs.json` i `fs/`.

Folder `files/` zawiera pliki dodawane do systemu: `/init`, `/etc/rcS`, `/etc/profile`, wiadomość powitalną i instalator `apt`.

# Źródła systemu Linux w WebOS

Wszystkie pliki binarne w tym folderze pochodzą z oficjalnych pakietów Ubuntu 18.04 LTS (bionic) dla architektury i386,
pobranych z http://archive.ubuntu.com/ubuntu/. Kody źródłowe tych pakietów (na licencjach GPL i innych licencjach open source)
są dostępne w tym samym archiwum, np. poleceniem `apt-get source <pakiet>` albo na https://launchpad.net/ubuntu/+source/<pakiet>.

- `vmlinuz.bin` – jądro z pakietu `linux-image-4.15.0-213-generic` (4.15.0-213.224)
- `initrd.img` – system startowy zbudowany z pakietów: `busybox-static`, `nano`, `libc6`, `libncursesw5`, `libtinfo5`, `ncurses-base`; moduły 9p z `linux-modules-4.15.0-213-generic`
- `fs/` i `fs.json` – programy instalowane poleceniem `apt install` (pliki nazwane skrótem SHA-256, format systemu plików 9p emulatora v86):

  - `python3`: python3.6-minimal 3.6.9-1~18.04ubuntu1.12, libpython3.6-minimal 3.6.9-1~18.04ubuntu1.12, libssl1.1 1.1.1-1ubuntu2.1~18.04.23, libexpat1 2.2.5-3ubuntu0.9, zlib1g 1.2.11.dfsg-0ubuntu2.2, libpython3.6-stdlib 3.6.9-1~18.04ubuntu1.12, mime-support 3.60ubuntu1, libbz2-1.0 1.0.6-8.1ubuntu0.2, libdb5.3 5.3.28-13.1ubuntu1.1, libffi6 3.2.1-8, liblzma5 5.2.2-1.3ubuntu0.1, libmpdec2 2.4.2-1ubuntu1, libreadline7 7.0-3, libsqlite3-0 3.22.0-1ubuntu0.7
  - `lua5.3`: lua5.3 5.3.3-1ubuntu0.18.04.1, libreadline7 7.0-3
  - `tcc`: tcc 0.9.27-5, libc6-dev 2.27-3ubuntu1.6, libc-dev-bin 2.27-3ubuntu1.6, linux-libc-dev 4.15.0-213.224
  - `htop`: htop 2.1.0-3
  - `sqlite3`: sqlite3 3.22.0-1ubuntu0.7, libreadline7 7.0-3, zlib1g 1.2.11.dfsg-0ubuntu2.2, libsqlite3-0 3.22.0-1ubuntu0.7
  - `figlet`: figlet 2.2.5-3
  - `cmatrix`: cmatrix 1.2a-5build3, libncurses5 6.1-1ubuntu1.18.04.1
  - `bc`: bc 1.07.1-2, libreadline7 7.0-3
  - `sl`: sl 3.03-17build2, libncurses5 6.1-1ubuntu1.18.04.1
  - `tree`: tree 1.7.0-5
  - `jq`: jq 1.5+dfsg-2, libjq1 1.5+dfsg-2, libonig4 6.7.0-1
  - `vim-tiny`: vim-tiny 8.0.1453-1ubuntu1.13, vim-common 8.0.1453-1ubuntu1.13, xxd 8.0.1453-1ubuntu1.13, libacl1 2.2.52-3build1, libattr1 2.4.47-2build1, libselinux1 2.7-2build2, libpcre3 8.39-9ubuntu0.1
  - `ncdu`: ncdu 1.12-1
  - `nethack-console`: nethack-console 3.6.0-4, nethack-common 3.6.0-4, libncurses5 6.1-1ubuntu1.18.04.1

Emulator: [v86](https://github.com/copy/v86) (licencja BSD-2-Clause, zob. `../v86/LICENSE.txt`).
Terminal: [xterm.js](https://github.com/xtermjs/xterm.js) (licencja MIT, zob. `../vendor/xterm/LICENSE.txt`).

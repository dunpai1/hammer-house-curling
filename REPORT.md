# Hammer House Curling 交付报告

在 curling-makefun-20261229 内从零编写静态游戏、测试、打包入口和文档。未联网，未改动 vendor/makefun-game.ts。打包验证使用 /tmp 下的独立副本，验证结束已删除副本和临时 PNG。

## 采用的规则和假设

- 每队每局 6 壶，共 8 局。首局 Amber 后手，之后得分方先手，空白局不换后手。常规局平分加赛一局，加赛仍平分记平局。
- 整壶必须越过 hog line，撞过其他壶时豁免。整壶越过场地边界才移除。允许从第一壶起击打防守壶。
- 营垒压线有效。只计比对方最近进营壶严格更近的壶，两队最近壶等距记空白局。
- 冰道按单屏压缩。物理以 1/120 秒为步长，使用等质量弹性碰撞。默认入口是静止封面，开始实战后玩家执 Ruby。
- 轻点直接投壶，长按蓄力。↑ / ↓ 或 Shift 加左右键微调瞄准，单按左右键控制旋转。

## 交付清单

| 文件 | 行数 | 状态 |
| --- | ---: | --- |
| `LICENSE` | 21 | 新增 |
| `README.md` | 64 | 新增 |
| `REPORT.md` | 143 | 新增 |
| `game/index.html` | 17 | 新增 |
| `game/src/ai.js` | 76 | 新增 |
| `game/src/audio.js` | 71 | 新增 |
| `game/src/config.js` | 23 | 新增 |
| `game/src/input.js` | 168 | 新增 |
| `game/src/main.js` | 65 | 新增 |
| `game/src/physics.js` | 81 | 新增 |
| `game/src/render.js` | 439 | 新增 |
| `game/src/scoring.js` | 29 | 新增 |
| `game/src/world.js` | 151 | 新增 |
| `game/style.css` | 23 | 新增 |
| `main.ts` | 58 | 新增 |
| `package.json` | 1 | 新增 |
| `screenshots/.gitkeep` | 0 | 空目录占位 |
| `tests/run.mjs` | 231 | 新增 |
| `vendor/makefun-game.ts` | 1203 | 预置，未修改 |

## 测试与终验

在项目根目录使用 Node v24.22.1。第 14 步与终验的断言测试执行同一条命令。

```sh
NODE=/opt/pirten-codex/workspace/tools-node/node
"$NODE" tests/run.mjs
```

两次均以退出码 0 结束，输出原文为

```text
ok 1 - elastic collision conserves momentum and energy
ok 2 - opposite curls mirror each other, straight draw stops at button
ok 3 - sweeping reduces friction and curl in proportion to intensity
ok 4 - pointer sweeping requires speed and position ahead of the stone
ok 5 - hog line, collision exception and complete exit at every boundary
ok 6 - takeout ejects the rival and leaves the shooter in play
ok 7 - only closer stones score, including a stone touching the house
ok 8 - scoring side leads next end, blank keeps hammer
ok 9 - 12 deliveries alternate, end waits, hammer rotates on actual score
ok 10 - regulation win, one extra end, tied finish and extra-end win
ok 11 - AI draws to button, guards a lead and takes out an exposed rival
ok 12 - AI targets and deliveries stay legal across all three error ranges
ok 13 - AI sweeping creates a trail and pause freezes motion
ok 14 - all four demo states are deterministic, populated and frozen
14 tests passed
```

第 14 步另用 Node 内存中的 Canvas 替身加载 main.js，检查四个片段切换、开始、蓄力、释放、刷冰、暂停及帮助文字。未生成图片。输出原文如下。

```text
cover Amber sweeping
aim Your turn  /  Aim
sweep Sweeping
score Ruby scores 2 points
Mock canvas and keyboard smoke passed
```

静态扫描命令如下。两次 grep 均无输出，退出码 1 表示零命中。

```sh
grep -RInE 'https?://|fetch\(|eval\(' game/
grep -RInE 'new[[:space:]]+Function|https?:|\b(fetch|eval)[[:space:]]*\(' game/
```

game/src 共 9 个模块，game/index.html 为 648 字节。screenshots 仅有空的 .gitkeep，项目根目录无 WAITING.md。文件清单由 find 和 wc -l 统计。

终验时 Node 子进程启动受限，返回 EPERM。改用 shell 直接执行上述测试和扫描后完成验证。

## 打包复现

下列命令在项目外的临时副本放入 68 字节的 1×1 PNG。两轮分别使用当时版本的 main.ts。第二次执行前加入过期文件，核对输出清理及复制内容。

```sh
NODE=/opt/pirten-codex/workspace/tools-node/node
TMPROOT=$(mktemp -d /tmp/hammer-house.XXXXXXXX)
mkdir -p "$TMPROOT/source"
cp -R main.ts vendor game screenshots "$TMPROOT/source/"
cd "$TMPROOT"
printf '%s' 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=' | base64 --decode > source/screenshots/cover.png
export MAKEFUN_OUTPUT_DIR="$TMPROOT/output"
"$NODE" source/main.ts
sha256sum output/dossier.json
cp output/dossier.json first.json
touch output/stale.tmp
"$NODE" source/main.ts
sha256sum output/dossier.json
cmp first.json output/dossier.json
test ! -e output/stale.tmp
diff -r source/game output/game
diff -r source/screenshots output/screenshots
```

第 16 步第一版的哈希输出为

```text
e0b3b4c8b8c6e489780fe56456c6e15afb9036cd7f5a505d7b49bdf6813611f7  output/dossier.json
e0b3b4c8b8c6e489780fe56456c6e15afb9036cd7f5a505d7b49bdf6813611f7  output/dossier.json
```

首版字节可重复，但额外序列化把官方库返回的 Uint8Array 变成了数字键对象。第 17 步改为原样写字节，按名称递归复制，保护项目源路径并补充错误信息。再次执行两次并用 JSON.parse 核对 cover 等于 0、images 长度为 1、封面字节与临时 PNG 一致。还尝试把源 game 目录指定为输出，验证清理前拒绝该路径。

最终版验证输出原文为

```text
bd5c762f6eefc6dda4cee9cdb8e11d77d6ed51025e69d0b88b92de440c564828  output/dossier.json
bd5c762f6eefc6dda4cee9cdb8e11d77d6ed51025e69d0b88b92de440c564828  output/dossier.json
PASS: decoded JSON, cover index 0, one matching PNG
PASS: byte comparison, stale output cleanup, game copy
Output overlaps a project source: game
PASS: screenshots copy and source guard
```

## 发布前提和未验证项

项目截图目录按约定只有 .gitkeep。对空目录的临时副本实测，官方库返回下列信息，需由验收方补入真实截图再生成提交包。上面的哈希只对应临时样本。

```text
buildDossier: screenshots/ holds no image: the first is the cover
```

未在真实浏览器或触屏设备上检查布局、实际手感、声音与截图，也未用 Node 22 或真实评审截图打包。未提交到外部服务。

## 复盘

本单最容易出错的是把官方库已编码的 JSON 字节再次序列化，导致两次哈希虽相同，封面字段却无法读取。

## 2026-12-29 修复 grader 的 run_completes 失败

旧版对输出目录本身调用 `rmSync`，普通目录会被替换，挂载点会报 EBUSY。新版保留原有的路径和真实路径检查，先用 `mkdirSync` 确保目录存在，再逐项删除目录内容。复制、写入官方库返回的字节及失败时的错误处理保持原样。

### 回归测试

从项目根目录执行，指定的 Node 为 v24.22.1。两条测试命令均退出 0。

```sh
NODE=/opt/pirten-codex/workspace/tools-node/node
"$NODE" tests/run.mjs
"$NODE" tests/packaging.mjs
```

```text
ok 1 - elastic collision conserves momentum and energy
ok 2 - opposite curls mirror each other, straight draw stops at button
ok 3 - sweeping reduces friction and curl in proportion to intensity
ok 4 - pointer sweeping requires speed and position ahead of the stone
ok 5 - hog line, collision exception and complete exit at every boundary
ok 6 - takeout ejects the rival and leaves the shooter in play
ok 7 - only closer stones score, including a stone touching the house
ok 8 - scoring side leads next end, blank keeps hammer
ok 9 - 12 deliveries alternate, end waits, hammer rotates on actual score
ok 10 - regulation win, one extra end, tied finish and extra-end win
ok 11 - AI draws to button, guards a lead and takes out an exposed rival
ok 12 - AI targets and deliveries stay legal across all three error ranges
ok 13 - AI sweeping creates a trail and pause freezes motion
ok 14 - all four demo states are deterministic, populated and frozen
14 tests passed
ok - preserved output inode and removed stale file and directory
ok - copied game and screenshots byte-for-byte and wrote dossier.json
```

新增测试在临时项目中预置旧文件和含文件的旧子目录，打包期间保持原目录文件描述符打开，防止删除重建后复用 inode。它还核对两个目录的相对路径与文件字节，并解析 dossier 检查封面。用旧入口运行同一测试时退出 1，断言原文为

```text
AssertionError [ERR_ASSERTION]: output directory was replaced

403913 !== 403909
```

用 `/opt/node22/bin/node --experimental-strip-types tests/packaging.mjs` 补测也退出 0。

```text
(node:25) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
ok - preserved output inode and removed stale file and directory
ok - copied game and screenshots byte-for-byte and wrote dossier.json
```

### 从 / 启动与两次打包

仓库的 `screenshots/` 只有 `.gitkeep`。以下成功用例只在临时副本添加与上次验证相同的 1×1 PNG，哈希仅对应此样本。准备命令在项目根目录执行，后续各段沿用同一个 T。本次临时目录为 `/tmp/hammer-run.uLyr5Pc5`。

```sh
T=$(mktemp -d /tmp/hammer-run.XXXXXXXX)
export T NODE
mkdir -p "$T/bot" "$T/output"
cp -R main.ts package.json game vendor screenshots "$T/bot/"
printf '%s' 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=' | base64 --decode > "$T/bot/screenshots/cover.png"
(
set -eu
export MAKEFUN_OUTPUT_DIR="$T/output"
cd /
mkdir -p "$T/output/stale-dir"
touch "$T/output/stale.tmp" "$T/output/stale-dir/old"
exec 3<"$T/output"
printf 'cwd=%s\n' "$PWD"
stat -Lc 'before=%d:%i' /proc/self/fd/3
"$NODE" "$T/bot/main.ts"
printf 'exit=%s\n' "$?"
stat -Lc 'after=%d:%i' "$T/output"
test "$T/output" -ef /proc/self/fd/3
test ! -e "$T/output/stale.tmp"
test ! -e "$T/output/stale-dir"
test -s "$T/output/dossier.json"
diff -r "$T/bot/game" "$T/output/game"
diff -r "$T/bot/screenshots" "$T/output/screenshots"
echo 'PASS: same directory, stale entries gone, game and screenshots match'
cp "$T/output/dossier.json" "$T/first.json"
)
```

```text
cwd=/
before=33:403633
exit=0
after=33:403633
PASS: same directory, stale entries gone, game and screenshots match
```

再次写入旧内容，重跑后比较两轮 dossier。两次 `diff -r` 和 `cmp` 均无差异。

```sh
(
set -eu
export MAKEFUN_OUTPUT_DIR="$T/output"
cd /
mkdir "$T/output/stale-dir"
touch "$T/output/stale.tmp" "$T/output/stale-dir/old"
"$NODE" "$T/bot/main.ts"
printf 'exit=%s\n' "$?"
test ! -e "$T/output/stale.tmp"
test ! -e "$T/output/stale-dir"
diff -r "$T/bot/game" "$T/output/game"
diff -r "$T/bot/screenshots" "$T/output/screenshots"
cd "$T"
sha256sum first.json output/dossier.json
cmp first.json output/dossier.json
echo 'PASS: identical dossier bytes'
)
```

```text
exit=0
bd5c762f6eefc6dda4cee9cdb8e11d77d6ed51025e69d0b88b92de440c564828  first.json
bd5c762f6eefc6dda4cee9cdb8e11d77d6ed51025e69d0b88b92de440c564828  output/dossier.json
PASS: identical dossier bytes
```

### 真实 tmpfs 挂载点

在独立挂载命名空间运行 `unshare --user --map-root-user --mount bash "$T/mounted.sh"`。脚本用 `mount -t tmpfs -o size=16m tmpfs "$T/output"` 建立可写挂载点，预置陈旧文件和子目录，从 `/` 执行 `MAKEFUN_OUTPUT_DIR="$T/output" "$NODE" "$T/bot/main.ts"`，记录退出码、设备号和 inode。旧版原始输出为

```text
/tmp/hammer-run.uLyr5Pc5/output is a mountpoint
cwd=/ before=47:1
Cannot package Hammer House Curling into /tmp/hammer-run.uLyr5Pc5/output
, Unknown error: Device or resource busy '/tmp/hammer-run.uLyr5Pc5/output'
exit=1 after=47:1
same directory: yes
```

仅替换副本中的 `main.ts` 后，脚本退出 0，旧内容消失，dossier 非空。

```text
/tmp/hammer-run.uLyr5Pc5/output is a mountpoint
cwd=/ before=47:1
exit=0 after=47:1
same directory: yes
```

### Node v22.14.0 复测 grader 路径

用临时根目录、独立网络和挂载命名空间模拟 grader。只读挂载项目到 `/bot`，把可写 tmpfs 挂到 `/output`。chroot 从 `/` 启动，限时 10 秒。以下命令在本机 Linux 运行。

```sh
cat > "$T/grader.sh" <<'SH'
set -eu
J="$T/jail"
NODE22=/opt/node22/bin/node
mkdir -p "$J/bot" "$J/output"
cp -L --parents $(ldd "$NODE22" | awk '$3 ~ /^\// {print $3} $1 ~ /^\// {print $1}') "$J"
touch "$J/node"
mount --bind "$NODE22" "$J/node"
mount --bind "$T/bot" "$J/bot"
mount -o remount,bind,ro "$J/bot"
mount -t tmpfs -o size=16m tmpfs "$J/output"
findmnt -n -o FSTYPE,OPTIONS -M "$J/bot" | cut -d, -f1
findmnt -n -o FSTYPE,OPTIONS -M "$J/output" | cut -d, -f1
mkdir "$J/output/stale-dir"
touch "$J/output/stale.tmp" "$J/output/stale-dir/old"
exec 3<"$J/output"
stat -Lc 'before=%d:%i' /proc/self/fd/3
MAKEFUN_OUTPUT_DIR=/output timeout 10s /usr/sbin/chroot "$J" /node --experimental-strip-types /bot/main.ts
printf 'exit=%s\n' "$?"
stat -Lc 'after=%d:%i' "$J/output"
test "$J/output" -ef /proc/self/fd/3
test ! -e "$J/output/stale.tmp"
test ! -e "$J/output/stale-dir"
diff -r "$T/bot/game" "$J/output/game"
diff -r "$T/bot/screenshots" "$J/output/screenshots"
cmp "$T/first.json" "$J/output/dossier.json"
echo 'PASS: /bot read-only, /output mounted, same inode, stale entries gone, identical output'
SH
unshare --user --map-root-user --mount --net bash "$T/grader.sh"
```

```text
tmpfs ro
tmpfs rw
before=49:1
(node:34) ExperimentalWarning: Type Stripping is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
exit=0
after=49:1
PASS: /bot read-only, /output mounted, same inode, stale entries gone, identical output
```

### 保护路径与失败处理

在另一独立副本中把 `alias` 链接到 `bot/game`。逐项设置 `MAKEFUN_OUTPUT_DIR="$PWD/$path"` 后运行 `"$NODE" bot/main.ts`，检查退出码、错误原因和保护文件，汇总输出为

```text
bot exit=1 Refusing to clear the project or its parent directory
. exit=1 Refusing to clear the project or its parent directory
bot/game exit=1 Output overlaps a project source: game
bot/screenshots/new exit=1 Output overlaps a project source: screenshots
alias exit=1 Output overlaps a project source: game
alias/new exit=1 Output overlaps a project source: game
PASS: protected paths unchanged
```

另对不存在的输出路径运行 `MAKEFUN_OUTPUT_DIR="$T/new/out" "$NODE" "$T/bot/main.ts"`，用 `cmp` 核对输出。随后在项目根目录运行 `MAKEFUN_OUTPUT_DIR="$T/empty-cover" "$NODE" main.ts`，确认无封面时仍退出 1，未写 dossier。

```text
PASS: created missing output and matched first.json
Cannot package Hammer House Curling into /tmp/hammer-run.uLyr5Pc5/empty-cover
buildDossier: screenshots/ holds no image: the first is the cover
exit=1
```

真实挂载点已在本机验证。未调用 make.fun 服务端，未用正式游戏截图打包。正式运行前仍需按项目约定补入真实截图。

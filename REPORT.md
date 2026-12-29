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

[![Best Curling Game](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![Rank](https://make.fun/badge/best-curling-game-20261228-2125/dunpai1/hammer-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![Reward](https://make.fun/badge/best-curling-game-20261228-2125/dunpai1/hammer-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

# Hammer House Curling

你执红色 Ruby，电脑执琥珀色 Amber。把壶投到上方的圆心附近，或用更大的力度把对手的壶击出营垒。

## 离线游玩

游戏只用本地静态文件和浏览器接口，无需安装依赖。浏览器通常会限制用 file 协议加载 ES 模块。在项目根目录通过本地静态服务器打开游戏即可，例如使用下列命令。

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory game
```

在浏览器打开 `http://127.0.0.1:8080/`，单击 Start Match 或按回车开局。横屏显示更清楚。游戏资源、画面和声音全部来自 game 目录，顶部徽章仅用于本说明文档。

## 投壶与刷冰

| 操作 | 方法 |
| --- | --- |
| 瞄准 | 在冰面移动指针，看虚线预估无刷冰路线。↑ / ↓ 向左右微调，也可用 Shift 加 ← / → |
| 旋转 | Q / E 或 ← / → 选左旋或右旋。同方向重复按键可循环调节三档强度。触屏可按 Left / Right |
| 力度 | 单击或拖动力度条预设力度。长按冰面或空格从低到高蓄力，力度往返变化，松开投出 |
| 直接投壶 | 用 Enter 或 Deliver Stone 按当前力度出手。轻点冰面同时瞄准并出手，轻按空格也能投壶 |
| 刷冰 | 在移动壶前约一至三颗壶的距离快速横扫，或按住 S 或 Hold to Sweep。亮带标出刷过的路径 |
| 对手 | Easy、Club、Pro 依次减小电脑的方向和力度偏差。可在比赛中切换 |
| 局间 | Next End 或回车继续下一局。Restart 立即重开整场 |
| 其他 | P 或 Esc 暂停和恢复。H 或 How to play 查看帮助。Sound on / off 切换声音 |

先用约 44% 力度试投进营，旋转会在低速段带来更明显的偏移。投短了就刷冰，刷得越快，减速越慢，弧线也越直。要击出对方的壶，可将力度提高到约 80%，对准目标壶中心。

## 规则与简化

- 一场 8 局，每局每队 6 壶，交替投掷。Amber 首局持后手锤，后手队每局最后投。
- 营垒外圈压边也算进营。距圆心最近的一队，每颗严格近于对手最近进营壶的壶得 1 分。对方没有进营壶时，己方所有进营壶都得分。两队最近壶等距或双方都未进营则为空白局。
- 得分方下一局先投，对方拿后手。空白局保留原后手。8 局后平分再赛一局，加赛后仍平分记平局。
- 投出的壶静止时必须整体越过红色 hog line。撞过别的壶可以豁免。整壶越过后线、侧线或底边即移除，被击出的壶同样处理。没有墙面反弹。
- 省略自由防守区保护，任何一投都可以击打防守壶。冰道纵向按单屏游戏压缩，物理参数以可操作性为准。

## 演示与测试

在入口地址后加 `#demo=cover`、`#demo=aim`、`#demo=sweep` 或 `#demo=score`，分别查看封面、瞄准、刷冰和局末计分。无片段时默认封面。演示不会自动推进，开始比赛后进入实战。

在项目根目录执行测试。本机使用随工作区提供的 Node v24。

```sh
NODE=/opt/pirten-codex/workspace/tools-node/node
"$NODE" tests/run.mjs
```

## 提交打包

验收方补入真实截图后再执行打包。screenshots 里按文件名排序的第一张图是封面，最多 4 张，每张不超过 262144 字节。当前目录只保留 .gitkeep，官方库会拒绝空图集。main.ts 使用 Node 标准库与随附的官方库，可用支持 TypeScript 类型剥离的 Node 22 或更高版本运行。

```sh
NODE=/opt/pirten-codex/workspace/tools-node/node
OUT=$(mktemp -d)
MAKEFUN_OUTPUT_DIR="$OUT" "$NODE" --experimental-strip-types main.ts
sha256sum "$OUT/dossier.json"
```

输出包含 game、screenshots 和 dossier.json。每次打包都会清空指定输出目录，未设置环境变量时默认写入 `/output`，请使用专用目录。

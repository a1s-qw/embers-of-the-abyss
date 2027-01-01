# 4.1 战斗性能与 4.2 发布检查

战斗模拟固定为每秒 120 步，渲染上限独立设置。单帧最多追赶 100 毫秒，标签页隐藏时暂停计时，恢复时清空积压。极端卡顿时会牺牲模拟追赶速度。掉帧后自动降低画质上限内的实际档位，恢复较慢，避免来回切换。镜头震动沿用 4.0.1 的限制。

高密度投射物按 96 像素网格查询候选，按原顺序做距离和视线检测。缓存地形、视野和反向寻路，按步限制搜索展开数。复用已失效的投射物、粒子和飘字。回收池达到容量只丢弃闲置对象，不会提前取消伤害。80 枚弹道起尝试 WebGL 2 实例化绘制。其余场景仍用 Canvas 2D。

## 基准记录

[首次完整回归](https://github.com/a1s-qw/embers-of-the-abyss/actions/runs/53156681339) 使用 GitHub 托管的 Linux 测试机、无头 Chrome、1280 × 720、60 帧上限、高画质起步、自动调节。每组预热约 2.1 秒，采样约 3.4 秒。结果是一次独立战斗场景采样，受机器和调度影响。

| 场景 | 平均 FPS | 1% Low | 结束画质 | 弹道绘制 |
| --- | ---: | ---: | --- | --- |
| 主城 | 60 | 60 | 高 | 2D |
| 30 怪 | 60 | 60 | 高 | 2D |
| 100 怪 | 60 | 60 | 高 | 2D |
| 200 怪 + 500 弹道 | 48 | 30 | 中 | 2D |

使用主城地形、实际怪物模板和战斗更新、渲染函数。测试角色无敌，敌人会追踪和移动，主动攻击处于冷却，玩家的火焰箭按帧补足。测试不包括 React 界面、完整副本和所有 Boss 逻辑。软件 WebGL 另测三种图形的像素与上下文丢失后的回退，不用于报告硬件加速收益。

长时测试在 Node 中执行 864000 次更新，每秒发射 8 枚弹道和 12 个粒子。清空怪物，跳过绘制。在模拟第 5、30、60、90、120 分钟主动回收后，JS 堆依次为 35.4、34.5、34.5、34.2、34.2 MB。此结果仅覆盖被测更新循环。持续两小时实机游玩、显存和系统总内存仍需另测。

## 复测

使用 Node 24 和 Chrome。在项目根目录安装依赖并运行下列命令。设置环境变量 EMBERS_SOAK=1 后，第二个测试命令会包含加速长时测试。

```sh
npm install
npm run build
node --check server.js
npm test
EMBERS_SOAK=1 node --expose-gc --test tests/runtime.test.cjs
npm install --no-save playwright-core@1.55.0
node server.js
```

保持本地服务运行，在另一个终端依次执行以下命令。

```sh
node tests/keyboard.mjs
node tests/guild.mjs
node tests/expedition.mjs
node tests/performance.mjs
node tests/salvo.mjs
node tests/windows.mjs
```

最后一项使用模拟的桌面接口检查浏览器中的文件导入、显示参数和恢复流程。磁盘写入、轮换覆盖与无效数据保护由 Rust 单测检查。GitHub Actions 的 Build Windows portable 可手动重新打包，无需在本机安装 Rust。Windows 构建和存档位置见 [客户端说明](CLIENT_42.md)。

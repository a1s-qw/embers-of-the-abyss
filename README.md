# 《深渊余烬：像素刷宝录》 (Embers of the Abyss)

一款对标暗黑破坏神 2 / 流放之路 / 英雄攻城记（Heroes of Hammerwatch）机制深度的网页端 **像素级地下城刷宝 ARPG**，基于 **React 18 + TypeScript + HTML5 Canvas 2D + Vite** 构建，采用 CC0 开源手绘像素图集（`0x72 DungeonTileset II` 与 `Dungeon Crawl Stone Soup RLTiles`）。

- **给外部 AI 的代码审查与优化交接文档**：请优先阅读 **[AI_REVIEW_GUIDE.md](./AI_REVIEW_GUIDE.md)**
- **完整游戏策划大纲（v2.0）**：见 **[docs/GAME_DESIGN_OUTLINE.md](./docs/GAME_DESIGN_OUTLINE.md)**
- **开源美术署名与协议**：见 **[CREDITS.md](./CREDITS.md)**

---

## 核心特性概览

- **三大基础职业 × 6 大升华专精**：灰烬剑圣（狂怒战神 / 不朽圣堂）、奥术秘法师（元素宗师 / 虚空秘术师）、暗影游侠（鹰眼死神 / 剧毒诡术师）
- **36 个主动技能 × 108 种形态改造符文 + 91 节点星盘被动天赋树**（含 12 个核心基石天赋 Keystones）
- **深度刷宝与做装系统**：
  - 10 大装备槽位、38 种低阶/扩展/精华底材
  - 124 种词缀族系（`T7` ~ `T0` 八阶强度，受 `iLvl 1~100` 严格控制）
  - 24 号符文与 **30 组暗黑 2 式灰色多孔底材【符文之语】**
  - 12 套职业套装、60 件传奇暗金装备、7 种工艺通货（蜕变/增幅/富豪/混沌/崇高/神圣/瓦尔腐化宝珠）
- **长线终局进度（Lv.1 ~ Lv.100）**：
  - 普通 / 噩梦 / 地狱三周目 × 五大生态章节（共 75 层主线随机迷宫 + 5 大章节守关 Boss）
  - `T1` ~ `T16` 异界深渊舆图、四大深渊使徒与 100 级终极真神阿撒托斯
- **五层像素光影渲染引擎**：多层磨损地表装饰、伪环境光遮蔽（AO）、手绘多帧精灵 + 360° 持握武器挥砍刀光、离屏动态火把/技能多光源混合渲染、暗黑哥特双液球 HUD

---

## 本地运行与构建

需要 **Node.js >= 20**（或 **Bun**）：

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发热更新服务 (默认 http://localhost:5173)
npm run dev

# 3. 类型检查与生产构建
npm run build

# 4. 使用生产静态服务器预览 (默认 http://localhost:8080)
npm start
```

---

## 目录结构

```text
.
├── AI_REVIEW_GUIDE.md             # 面向 AI 编程助手的架构导读、问题清单与审查提示词
├── CREDITS.md                     # CC0 开源像素资产来源与许可声明
├── docs/
│   └── GAME_DESIGN_OUTLINE.md     # v2.0 完整游戏策划与数值大纲
├── index.html                     # 页面入口
├── public/
│   └── assets/                    # 469 张精选 CC0 像素精灵、地形砖块、装备与技能图标
├── server.js                      # Express 生产环境静态托管服务 (Cloud Run 入口)
└── src/
    ├── App.tsx                    # 顶层状态协调、哥特 HUD、快捷键与弹窗调度
    ├── main.tsx                   # React 挂载入口
    ├── styles/
    │   └── index.css              # 全局哥特像素 UI 样式与响应式布局
    ├── types/
    │   └── game.ts                # 全局核心数据结构定义 (存档、装备、词缀、技能、怪物)
    ├── data/
    │   ├── assetManifest.ts       # 像素贴图路径清单与精灵帧动画坐标表
    │   ├── skillsData.ts          # 3 职业、6 升华、36 技能×108 符文、91 节点星盘天赋
    │   ├── affixesAndLoot.ts      # 124 词缀、38 底材、24 符文、30 符文之语、12 套装、60 暗金、掉落生成器
    │   └── monstersAndProgression.ts # Lv1-100 经验曲线、12 精英词缀、21 怪物、5 章 Boss、4 使徒与终极 Boss
    ├── engine/
    │   ├── combatEngine.ts        # 核心即时战斗循环、Canvas 五层渲染、碰撞寻路、技能投射物、主城交互
    │   ├── dungeonGen.ts          # 主城布局与五大生态随机地牢/视野迷雾 (FOV) 生成器
    │   ├── statsCalc.ts           # 角色面板聚合计算（装备+套装+符文之语+星盘+升华+光环）
    │   ├── assetsLoader.ts        # 异步图片缓存加载器
    │   ├── audio.ts               # Web Audio API 程序化打击/掉落/技能音效合成器
    │   └── saveStorage.ts         # LocalStorage 自动存档与 Base64 存档码导入/导出
    └── components/
        ├── ItemTooltip.tsx        # 暗黑风装备悬浮详情对比卡片
        ├── InventoryModal.tsx     # 10 槽位纸娃娃装备栏、背包、储物箱与镶嵌操作
        ├── SkillsAndTreeModal.tsx # 36 技能加点/符文装配 + 91 节点交互式 Canvas/SVG 星盘与升华转职
        └── CraftingAndTownModal.tsx # 铁匠 7 通货打造、符文之语图鉴、传送阵与异界舆图仪
```

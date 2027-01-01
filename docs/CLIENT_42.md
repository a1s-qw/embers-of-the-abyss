# 深渊余烬 4.2 · Windows 客户端

在 Windows 10 或 11 x64 上解压后双击 Embers.exe。使用系统 WebView2 运行时，无需 Python、浏览器窗口或网络连接。程序没有购买代码签名证书。保留随包素材声明。

## 迁移角色

1. 用原来的浏览器和地址打开更新后的网页客户端。在英雄列表下选择“导出文件”，保存 .abyss。
2. 打开 Embers.exe，选择“导入文件”并核对角色。导入会替换客户端全部角色和仓库，系统先备份现有内容。旧版 ABYSS2 存档码也可以直接粘贴导入。
3. 两边独立保存。切换设备前重新导出一份。远征中未撤出的临时战利品和本局祝福不会随账号进度迁移。

主存档在 %LOCALAPPDATA%\com.a1sqw.embers\Saves\account.json。有进度变化时每五分钟自动备份，和手动备份共用六个轮换位置。点击“恢复本地备份”选择日期与角色。不要在客户端运行中手工编辑文件。

## 画面与操作

WASD 或方向键移动，空格闪避，V 远征，J 任务，O 设置。F3 切换性能监测，数据来自最近约一秒内游戏实际绘制的帧。1% Low 按最慢 1% 帧的平均耗时换算。JS 堆仅供参考，不含显存与系统总占用。

默认 60 FPS 上限、高画质与自动调节。档位可从低到极致，渲染分辨率按长宽比适配。显示器刷新率、窗口缩放和设备性能决定实际帧率。窗口尺寸按系统逻辑像素计算。弹道达到 80 枚时尝试 WebGL 2 批绘，无法创建上下文时使用 2D。低画质保留危险区与命中判定。

## 从源码构建

使用 Node 24、稳定版 Rust MSVC 和 Visual Studio C++ 桌面编译工具。安装 npm 依赖后执行 npm run desktop。输出为 src-tauri/target/release/Embers.exe。运行 npm test 和 cargo test --manifest-path src-tauri/Cargo.toml --release --locked 检查逻辑及磁盘存档。

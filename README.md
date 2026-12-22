# NOËL · 冰晶圣诞树

用手指在空中画一个圈，送给屏幕前的人一朵心形烟花。

一场 40 秒的 WebGL 粒子光影秀。冰晶树卷成星河，化作极光下的鲸、振翼的蝴蝶和月夜奔跑的鹿，最后在烟花里重新成树。你可以随时选一幕停留，用鼠标、触屏或摄像头控制粒子。

[下载 ZIP](https://github.com/Hiagormi/noel-particles/archive/refs/heads/main.zip) · [交互手册](#交互手册) · [开发与重建](#开发与重建)

![冰晶树与烟花，底栏可选择场景](docs/tree.jpg)

## 快速开始

1. 下载 ZIP 并完整解压，或运行 `git clone https://github.com/Hiagormi/noel-particles.git`。
2. 用 Edge 或 Chrome 打开 `index.html`。已包含配乐和手势模型，可以离线运行。
3. 点击左下角「开启音乐」从头看完整演出。第 11 秒左右开始换景，右上角可以全屏或重播。

如果浏览器限制本地文件使用摄像头，请用 Python 3 启动本机服务。Windows 可双击 `启动.bat`，其他系统可在项目目录运行 `python3 server.py`。打开网页后点击「手势」，允许摄像头，并将整只手放入左下角的预览画面。用完在终端按 Ctrl+C 停止服务。

**Quick start** · Extract the ZIP and open `index.html` in Chrome or Edge. Click the bottom-left button for music. For camera gestures, run `python3 server.py` and click the hand icon. All processing stays in the browser.

## 交互手册

| 想做什么 | 鼠标、触屏或键盘 | 摄像头手势 |
| --- | --- | --- |
| 换景 | 点底栏图标，或按 ← / → | 比 V 并短暂停留，收手再比可继续换景 |
| 散开和聚合 | 点画面或右下角按钮 | 张掌散开，握拳聚合 |
| 旋转和缩放 | 拖动旋转，滚轮或双指缩放 | 左右移动手掌旋转 |
| 画星光 | 移动鼠标或滑动手指 | 单伸食指移动 |
| 放心形烟花 | 连贯画一个大圈，回到起点 | 用食指在空中画圈 |
| 放普通烟花 | 长按约半秒，或点「烟花」 | 没有照片时捏合拇指和食指 |
| 看照片 | 点「添加照片」，再点照片放大 | 有照片时捏合查看，再次捏合关闭 |

「停留」会暂停换景，场景内的动效继续播放。手动选景、散开或聚合也会暂停换景。点「连播」继续，点「重播」让音乐和画面重新对齐。

摄像头只在主动开启手势后使用。再次点击「手势」或切换到其他标签页会关闭摄像头。照片和视频帧只在当前浏览器中处理，刷新页面会清空照片。

![星河、鲸跃、蝶梦和金鹿四幕实拍](docs/scenes.jpg)

## 开发与重建

项目使用原生 JavaScript、WebGL 和 Canvas 2D。日常修改无需安装依赖或执行构建命令。

| 文件 | 用途 |
| --- | --- |
| `app.js`、`gestures.js` | 演出时间、输入事件、相册与手势识别 |
| `particles.js`、`shapes.js` | 粒子生成、着色器、场景间的变形 |
| `whale.js`、`stag.js` | 鲸和鹿的点云与关节运动 |
| `crystal.js`、`lettering.js`、`show.js` | 冰晶、手写字、环境光、轨迹和烟花 |

**重新生成配乐**需要 Node.js 和带 libmp3lame 的 FFmpeg。在 `music` 目录运行 `node compose.cjs` 会覆盖该目录的 `noel.mp3`。全曲由脚本合成。

**重新打包手势资源**只在更新依赖时需要。把 [Tasks Vision 0.10.21 的 npm 压缩包](https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.21.tgz) 和 [Hand Landmarker 模型](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full/resolve/main/hand_landmarker.task) 分别保存为 `vendor/tasks-vision-0.10.21.tgz` 和 `vendor/hand_landmarker.task`。在项目根目录运行 `python3 vendor/pack.py` 重新生成 `vendor/hands.js`。这个文件将手势运行库和模型打包在一起，方便直接打开本地网页。

## 许可

本项目的原创代码、配乐与演示截图采用 [MIT 许可](LICENSE)。内置的 MediaPipe 运行库与模型保留 [Apache-2.0 许可](vendor/LICENSE.txt)，详见[第三方声明](vendor/NOTICE.txt)。

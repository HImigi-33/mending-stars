# 补星记

一款在浏览器里直接玩的 3D 卡通平台跳跃闯关游戏。布偶熊 himigi 走进小满的梦里，把碎掉的星星一片片找回来。

**[点这里开始玩](https://himigi-33.github.io/mending-stars/)**

![himigi 坐在旧布谷的草地上](docs/cover.jpg)

## 关卡

| 关卡 | 专属能力 | 用法 |
|---|---|---|
| 旧布谷 | 蒲公英伞 | 空中按住空格，慢慢飘 |
| 停摆钟楼 | 毛线钩索 | E 或鼠标右键，荡过去 |
| 翻面海 | 翻面 | E 或鼠标右键，切换布的正反面 |

## 操作

| 动作 | 键盘鼠标 | 手柄 |
|---|---|---|
| 移动 | W A S D | 左摇杆 |
| 转镜头 | 移动鼠标（先点一下画面） | 右摇杆 |
| 跳跃、二段跳 | 空格，按住跳得更高，空中再按一次 | A |
| 飞扑 | Shift 或鼠标左键，落地前能用一次 | X |
| 攀爬 | 朝平台边缘跳，会自己抓住；继续往前就翻上去，往回拉松手 | 左摇杆 |
| 关卡能力 | E 或鼠标右键 | Y |
| 暂停 | Esc 或 P | |

触屏设备会显示虚拟按键。觉得卡的话，在暂停菜单里可以调画质和帧率。

## 本地运行

需要 Node.js。

```
npm install
npm run dev
```

然后打开 http://localhost:5178 。

- `npm test`：跑物理测试
- `npm run build`：打包成单个 HTML 文件，放在 `dist/`

## 用到的东西

- [Three.js](https://threejs.org)（MIT 许可，见 `js/vendor/LICENSE-three.txt`）
- 字体：[站酷快乐体](https://fonts.google.com/specimen/ZCOOL+KuaiLe)，由 Google Fonts 加载

模型、贴图、音乐和音效都由代码实时生成，没有外部素材文件。

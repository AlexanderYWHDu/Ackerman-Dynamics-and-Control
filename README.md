# 阿克曼小车：动力学、控制与 SLAM

用 [VitePress](https://vitepress.dev/) 搭建的知识整理网站。内容是 `docs/` 下的 Markdown 文件，支持 LaTeX 公式、全文搜索和交互仿真。

## 本地运行

需要 Node.js 20 或更新版本。

```bash
npm install
npm run dev
```

然后打开终端中显示的地址（默认 http://localhost:5173）。其他命令：`npm run build` 生成静态网站，`npm test` 测试仿真代码。

## 添加内容

1. 在对应目录新建 `.md` 文件，例如 `docs/control/adaptive.md`。
2. 在 `docs/.vitepress/config.mjs` 的 `sidebar` 中加一行。

行内公式写 `$...$`，独立公式写 `$$...$$`。

## 目录

| 路径 | 内容 |
| --- | --- |
| `docs/modeling/` | 运动学、动力学 |
| `docs/control/` | 轨迹跟踪控制、交互仿真 |
| `docs/slam/` | 里程计与状态估计、SLAM |
| `docs/planning/` | 路径规划 |
| `docs/reference/` | 符号约定、参考资料 |
| `docs/.vitepress/sim/` | 仿真核心（纯 JS，有测试） |
| `docs/.vitepress/components/` | 页面交互组件 |

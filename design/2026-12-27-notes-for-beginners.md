# 讲解改写：只懂线代、微分方程和状态空间也能看懂

日期：2026-12-27。状态：方案已由用户确认，先做建模章，看过效果后再做其余各章。

## 目的

现有推导完整，但默认读者懂概率、最优控制、李括号等内容，正文也没有图。目标读者只学过线性代数、微分方程、基础控制和 ẋ = Ax + Bu。

## 做法

- 多章都要用的概念放进新的 Background 章（线性系统、概率、最小二乘），只用一次的在原处解释。
- 每节顺序：要解决什么问题 → 图和直觉 → 逐步推导 → 代入数字算一遍。
- 超出基础的证明先讲直观结论，完整推导放进折叠块，不删除。
- 全章用同一辆例子车：L = 0.3 m、W = 0.2 m、m = 3 kg、Iz = 0.05 kg·m²、Cf = 180 N/rad、Cr = 195 N/rad，与游戏里的车接近。
- 太长的页面拆开；旧网址和旧锚点继续有效。

## 演示

- 图和演示都用 SVG：没有 JavaScript 也能看到初始状态，自动跟随深浅色，文字清晰。
- 都由滑块控制，键盘可用。不自动播放，只有点了播放才动。
- 计算放在 `docs/.vitepress/sim/`，不依赖浏览器，有测试。组件放在 `docs/.vitepress/demos/`。

## 第一阶段：建模章

| 页面 | 演示 | 静态图 |
| --- | --- | --- |
| Linear Systems（新） | 特征值与相图、线性化误差、步长与稳定 | |
| Kinematics | 方向盘与转向中心、三步侧移、积分方法比较 | 车身坐标、车轮约束、(v, ω) 范围、弦与弧 |
| Dynamics | 轮胎接地面与力曲线、车速与转向特性 | 侧偏角与受力、坡道受力、双线摆 |

## 第二阶段：控制章

| 页面 | 演示 | 静态图 |
| --- | --- | --- |
| Speed Control（从 tracking 拆出） | PI 阶跃响应与积分饱和 | 控制回路 |
| Geometric Steering | 预瞄圆弧、转向滞后与稳定、切弯、Stanley 收敛 | 预瞄几何、Stanley 误差、后轴内偏 |
| LQR（网址仍为 `/control/optimal`） | 一维代价曲线、权重、弯道前馈 | 路径误差 |
| MPC（新） | 与限幅 LQR 对比、两步 QP 的等高线 | |

旧页面里被移走的小节保留了锚点。计算在 `docs/.vitepress/sim/control.js` 和 `matrix.js`，测试在 `tests/control.test.js`。

## 第三阶段：规划章

| 页面 | 演示 | 静态图 |
| --- | --- | --- |
| Shortest Paths（网址仍为 `/planning/`） | 拖动起点和终点看 Dubins / Reeds–Shepp、回旋曲线与舵机速度 | 两圆的切线、三圆相切 |
| Search Around Obstacles（新，`/planning/search`） | 栅格 A* 与 Dijkstra、圆覆盖、转弯占用、Hybrid A*（可自己画障碍） | |
| Lanes and Speed（新，`/planning/trajectory`） | Frenet 坐标、五次多项式、采样避障、速度曲线 | |

计算在 `docs/.vitepress/sim/paths.js`、`search.js`、`planning.js`，测试在 `tests/planning.test.js`。首页动画仍用较小的 `hybridAstar.js`。

## 第四阶段：概率、最小二乘与 SLAM 章

| 页面 | 演示 | 静态图 |
| --- | --- | --- |
| Probability（新，Background） | 多次测量取平均、协方差椭圆、运动后的不确定度、融合两个估计 | |
| Least Squares（新，Background） | 直线拟合与异常点、用三个距离定位 | 稳健核的拉力 |
| Odometry（从 state-estimation 拆出） | 陀螺零偏与噪声造成的漂移 | 左右轮的圆弧 |
| Kalman Filter（网址仍为 `/slam/state-estimation`） | 一维滤波、看路标的 EKF、估计陀螺零偏 | |
| Scan Matching（从 slam 拆出） | ICP（房间和长走廊） | |
| Maps and Localization（从 slam 拆出） | 占据栅格、粒子滤波 | |
| SLAM | 闭环、错误闭环与稳健核 | |

计算在 `docs/.vitepress/sim/estimation.js` 和 `mapping.js`，测试在 `tests/estimation.test.js` 和 `tests/mapping.test.js`。首页动画仍用 `slam.js`，位姿图求解两处共用。

## 之后

笔记各章都已按这个标准重写。

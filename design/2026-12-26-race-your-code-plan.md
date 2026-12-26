# 人机对决赛车游戏：实现计划

**设计文档：** [2026-12-26-race-your-code-design.md](2026-12-26-race-your-code-design.md)

**结构：** 仿真、规则、玩家代码的编译都是纯 JS，可以在 Node 里测试。手动驾驶在页面主线程逐步仿真，玩家代码在 Web Worker 里一次算完整圈。每一圈都产生同样格式的轨迹（每 20 ms 一帧），页面只负责按时间播放轨迹。

**新依赖：** `codemirror`、`@codemirror/lang-javascript`、`@lezer/highlight`（编辑器），`acorn`（给语法错误定位行号）。都只进游戏页的打包文件。

**全局约束：** 界面英文；y 向上、逆时针为正；`tracking.js` 和现有模拟器不变；人和代码用同一个 `stepRace`；`npm test` 和 `npm run build` 必须通过。不自动提交。

## 重点检查的情况

1. 有中文输入法或开大写锁定时，驾驶按键仍有效（用 `event.code`）。
2. 驾驶途中失去焦点：暂停，并松开所有按键。
3. 计算过程中切换赛道：丢弃旧结果，不记到新赛道上。
4. 本地存储损坏或不可用：游戏照常能玩。
5. 代码返回 `undefined`、Promise、NaN，或者抛出的不是 Error：给出明确提示。

## 任务

每个任务先写测试，看到失败后再实现。

### 1. 车辆模型：`docs/.vitepress/sim/car.js`，测试 `tests/car.test.js`

- `RACER`：参数。`restState(x, y, psi)`：静止状态 `{x, y, psi, vx, vy, r, delta}`。
- `stepCar(state, {steer, throttle}, grip, dt) -> state`，`grip` 为 `'road'` 或 `'grass'`，内部用 2 ms 子步。
- 测试：低速转弯半径接近 `L/tan(δ)`；静止时打方向不会转动；全速打满方向、倒车都没有 NaN；草地上最高速度低于 1.8 m/s；转角变化不超过舵机速度；停车后继续刹车会倒车。

### 2. 赛道：`docs/.vitepress/sim/track.js`，测试 `tests/track.test.js`

- `TRACKS`：`[{id, name, width, length, points: [{x, y, psi, kappa, s}]}]`，由闭合三次 B 样条按弧长均匀采样得到。
- `locate(track, x, y) -> {s, offset}`，左侧为正。`pointAt(track, s) -> {x, y, psi, kappa}`，`s` 自动绕圈。
- 测试：首尾相接；最小转弯半径大于半个路宽，也大于车的最小转弯半径；不相邻的路段不重叠；`locate` 和 `pointAt` 互逆。

### 3. 比赛规则：`docs/.vitepress/sim/race.js`，测试 `tests/race.test.js`

- `TICK = 0.02`，`TIME_LIMIT = 90`，`SIM_VERSION`。
- `newRace(track)`、`stepRace(race, controls)`：修改 `race`，字段有 `car, t, place, onTrack, nextGate, missed, status, time, frames`；`status` 为 `'racing' | 'finished' | 'dnf'`。
- `poseAt(frames, t)`：两帧之间插值。
- 测试：跳过检查点时冲线无效；90 秒超时；圈速在两帧之间插值；角度跨 ±π 时插值正确。

### 4. 代码接口：`docs/.vitepress/sim/driver.js`、`playerCode.js`，测试 `tests/driver.test.js`

- `carView(race)`：设计文档里的 `car` 对象。`runLap(track, drive) -> {status, time, frames, error}`。
- `runPlayerCode(source, track) -> {status, time, frames, logs, error: {message, line} | null}`。
- 测试：接口字段的符号；语法错误、运行错误、错误返回值都有信息和正确行号；日志最多 200 行；出错前的轨迹保留；同一代码结果相同。

### 5. 示例代码、对手、键盘：`opponents.js`、`starter.js`、`keyboard.js`，测试 `tests/opponents.test.js`

- `OPPONENTS: [{id: 'bronze' | 'silver' | 'gold', name, create(trackId) -> drive}]`，`STARTER_CODE`。
- `keyboardControls(prev, keys, speed, dt) -> {steer, throttle}`，`keys` 为 `{up, down, left, right}`。
- 测试：每条赛道上示例慢于铜，铜慢于银，银慢于金；另一份参考代码比金快至少 3%；一个只会按键的机器人能跑完所有赛道并赢铜牌；全油门过发卡弯会出界。

### 6. 保存：`docs/.vitepress/game/storage.js`，测试 `tests/storage.test.js`

- `loadTrack(storage, id) -> {draft, manual, code}`，`saveTrack(storage, id, data) -> boolean`。
- 测试：读写一致；版本不同时只保留草稿；内容损坏或存储抛错时不崩溃。

### 7. 页面

- `sim/player.worker.js`：先发 `ready`，收到代码后计算并返回结果。
- `game/runInWorker.js`：`runInWorker(source, trackId) -> {promise, cancel}`，`ready` 之后计时 5 秒。
- `game/draw.js`：画赛道、检查点、轮胎印和车。
- `components/CodeEditor.vue`、`components/RaceGame.vue`、`docs/game.md`；修改 `config.mjs`、`index.md`、`README.md`。
- 在浏览器里逐条检查设计文档的“验收”和上面的五种情况，包括正式构建。

### 8. 独立审阅

请一个没参与实现的审阅者检查全部改动，修掉确认的问题。

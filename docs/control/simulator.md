# 交互仿真

<script setup>
import TrackingSim from '../.vitepress/components/TrackingSim.vue'
</script>

小车沿 8 字路径匀速行驶。调整参数，观察 [Pure Pursuit 与 Stanley](./tracking) 的跟踪效果。

<TrackingSim />

## 可以试试

1. Pure Pursuit：增大前视距离，观察弯道处的切弯。
2. Stanley：比较前轴与后轴误差。它控制的是前轴，所以后轴在弯道中自然偏向内侧。
3. 加入舵机延迟并提高速度，观察哪些参数会先开始振荡。

## 模型说明

仿真使用以后轴中心为参考点的[运动学自行车模型](../modeling/kinematics)，轴距 0.3 m，最大转角 30°，步长 10 ms。舵机用一阶惯性环节表示。模型**没有轮胎侧滑**，所以高速下的结果会比实车乐观。

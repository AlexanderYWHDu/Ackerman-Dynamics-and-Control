# 里程计与状态估计

SLAM 和控制都需要连续、低延迟的位姿估计。常用做法是用轮速和 IMU 做高频预测，再用激光或视觉低频校正。

## 阿克曼里程计

由后轮编码器得到位移 $\Delta s=(\Delta s_L+\Delta s_R)/2$，航向增量有三种来源：

| 来源 | 计算 | 主要误差 |
| --- | --- | --- |
| 前轮转角 | $\Delta\psi=\Delta s\tan\delta/L$ | 舵机零偏、间隙、侧滑 |
| 后轮差速 | $\Delta\psi=(\Delta s_R-\Delta s_L)/W_r$ | 打滑、轮径误差 |
| 陀螺仪 | $\Delta\psi=(\omega_z-b_g)\Delta t$ | 零偏漂移 |

其中 $W_r$ 是后轮距。用中点航向积分位置：

$$
\begin{aligned}
x_{k+1}&=x_k+\Delta s\cos(\psi_k+\tfrac{\Delta\psi}{2})\\
y_{k+1}&=y_k+\Delta s\sin(\psi_k+\tfrac{\Delta\psi}{2})\\
\psi_{k+1}&=\psi_k+\Delta\psi
\end{aligned}
$$

## 扩展卡尔曼滤波

取状态 $\mathbf x=[x,y,\psi]^\top$，输入 $\mathbf u=[v,\delta]^\top$。

**预测**

$$
\hat{\mathbf x}_k^-=f(\hat{\mathbf x}_{k-1},\mathbf u_k),\qquad
P_k^-=F_kP_{k-1}F_k^\top+G_kQ_uG_k^\top
$$

$$
F=\begin{bmatrix}1&0&-v\sin\psi\,\Delta t\\0&1&v\cos\psi\,\Delta t\\0&0&1\end{bmatrix},\qquad
G=\begin{bmatrix}\cos\psi\,\Delta t&0\\\sin\psi\,\Delta t&0\\\frac{\tan\delta}{L}\Delta t&\frac{v}{L\cos^2\delta}\Delta t\end{bmatrix}
$$

**更新**

$$
K_k=P_k^-H_k^\top(H_kP_k^-H_k^\top+R)^{-1}
$$

$$
\hat{\mathbf x}_k=\hat{\mathbf x}_k^-+K_k\big(\mathbf z_k-h(\hat{\mathbf x}_k^-)\big),\qquad
P_k=(I-K_kH_k)P_k^-
$$

## 实现要点

- 残差中的角度必须归一化到 $(-\pi,\pi]$。
- 使用传感器自身的时间戳，不要用消息到达时间。
- 把陀螺零偏加入状态，静止时可以可靠地校正它。
- 传感器外参错误会表现为与运动相关的系统误差，调协方差无法修复。

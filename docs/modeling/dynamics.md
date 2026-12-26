# 动力学

速度升高后，轮胎需要产生侧偏角才能提供横向力，车轮不再严格沿自身朝向运动。本页推导最常用的二自由度横向模型。

## 受力方程

假设 $v_x$ 恒定、转角较小、忽略侧倾和载荷转移：

$$
\begin{aligned}
m(\dot v_y+v_xr)&=F_{yf}+F_{yr}\\
I_z\dot r&=l_fF_{yf}-l_rF_{yr}
\end{aligned}
$$

其中 $v_xr$ 来自车体坐标系的旋转。

## 轮胎侧偏

小角度下，侧偏角与横向力为：

$$
\alpha_f=\delta-\frac{v_y+l_fr}{v_x},\qquad
\alpha_r=-\frac{v_y-l_rr}{v_x}
$$

$$
F_{yf}=C_f\alpha_f,\qquad F_{yr}=C_r\alpha_r
$$

线性关系只在小侧偏角下成立。更大范围可用 Magic Formula：

$$
F_y=D\sin\!\big(C\arctan(B\alpha-E(B\alpha-\arctan B\alpha))\big)
$$

纵向力与横向力共用附着能力，近似受摩擦圆约束：$F_x^2+F_y^2\le(\mu F_z)^2$。

## 状态空间形式

$$
\begin{bmatrix}\dot v_y\\\dot r\end{bmatrix}=
\begin{bmatrix}
-\dfrac{C_f+C_r}{mv_x} & -\dfrac{l_fC_f-l_rC_r}{mv_x}-v_x\\[2ex]
-\dfrac{l_fC_f-l_rC_r}{I_zv_x} & -\dfrac{l_f^2C_f+l_r^2C_r}{I_zv_x}
\end{bmatrix}
\begin{bmatrix}v_y\\r\end{bmatrix}+
\begin{bmatrix}\dfrac{C_f}{m}\\[2ex]\dfrac{l_fC_f}{I_z}\end{bmatrix}\delta
$$

::: warning 低速奇异
$v_x\to0$ 时矩阵发散。仿真起步或停车过程时，低速段应切换到运动学模型。
:::

## 不足转向与过度转向

稳态转弯时：

$$
\delta=\frac{L}{R}+K_{us}a_y,\qquad
K_{us}=\frac{m}{L}\left(\frac{l_r}{C_f}-\frac{l_f}{C_r}\right)
$$

| 条件 | 特性 | 表现 |
| --- | --- | --- |
| $K_{us}>0$ | 不足转向 | 同一半径下，速度越高需要的转角越大 |
| $K_{us}=0$ | 中性转向 | 转角与速度无关 |
| $K_{us}<0$ | 过度转向 | 超过临界速度 $v_{cr}=\sqrt{-L/K_{us}}$ 后开环不稳定 |

## 纵向动力学

$$
m\dot v_x=F_{drive}-F_{brake}-\tfrac12\rho C_dAv_x^2-C_{rr}mg\cos\theta-mg\sin\theta
$$

这里忽略了横纵向耦合项。小车速度较低时，空气阻力通常远小于滚动阻力和电机传动损失。

## 参数怎么测

| 参数 | 方法 |
| --- | --- |
| $m, l_f, l_r$ | 分别称量前后轴载荷：$l_f=L\,m_r/m$，$l_r=L\,m_f/m$ |
| $I_z$ | 双线摆测周期，或从 CAD 估算 |
| $C_f, C_r$ | 由不同速度的转向实验，对上面的状态方程做最小二乘辨识 |
| 舵机延迟、转角零偏 | 阶跃响应；直线行驶时估计零偏 |

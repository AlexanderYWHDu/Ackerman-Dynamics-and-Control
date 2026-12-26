# 运动学

运动学模型只描述几何约束，不考虑力。它假设车轮沿滚动方向运动、没有侧滑，适合低速和小横向加速度的情形。

## 阿克曼转向几何

转弯时，所有车轮的轴线应交于同一个瞬时转动中心（ICR）。ICR 位于后轴延长线上，到后轴中心的距离为 $R$，所以内侧前轮要比外侧转得更多：

$$
\tan\delta=\frac{L}{R},\qquad
\tan\delta_{in}=\frac{L}{R-W/2},\qquad
\tan\delta_{out}=\frac{L}{R+W/2}
$$

消去 $R$ 得到阿克曼条件：

$$
\cot\delta_{out}-\cot\delta_{in}=\frac{W}{L}
$$

这里 $R$ 和各转角取大小。实际转向梯形只能近似满足这个条件。

## 自行车模型

把左右车轮合并为一个等效车轮。以**后轴中心**为参考点：

$$
\dot x=v\cos\psi,\qquad
\dot y=v\sin\psi,\qquad
\dot\psi=\frac{v}{L}\tan\delta
$$

曲率 $\kappa=\tan\delta/L$，最小转弯半径 $R_{min}=L/\tan\delta_{max}$。

### 以质心为参考点

质心速度方向与车头之间存在夹角 $\beta$。设质心速度大小为 $v_c$：

$$
\beta=\arctan\!\left(\frac{l_r}{L}\tan\delta\right)
$$

$$
\dot x=v_c\cos(\psi+\beta),\qquad
\dot y=v_c\sin(\psi+\beta),\qquad
\dot\psi=\frac{v_c}{l_r}\sin\beta
$$

## 与差速小车的区别

阿克曼小车不能原地转向，$v=0$ 时 $\dot\psi=0$。上层算法若输出 $(v,\omega)$，需要换算为转角：

$$
\delta=\arctan\frac{L\omega}{v},\qquad v\neq0
$$

结果还要按 $|\delta|\le\delta_{max}$ 限幅；如果限幅生效，原来的 $\omega$ 就无法实现。

## 离散化

最简单的是前向欧拉法，步长 $\Delta t$ 较大时会有明显误差：

$$
\begin{aligned}
x_{k+1}&=x_k+v_k\cos\psi_k\,\Delta t\\
y_{k+1}&=y_k+v_k\sin\psi_k\,\Delta t\\
\psi_{k+1}&=\psi_k+\frac{v_k}{L}\tan\delta_k\,\Delta t
\end{aligned}
$$

## 什么时候不够用

稳态转弯的横向加速度约为 $a_y=v^2\kappa$。它增大后，轮胎侧偏不可忽略，应改用[动力学模型](./dynamics)。

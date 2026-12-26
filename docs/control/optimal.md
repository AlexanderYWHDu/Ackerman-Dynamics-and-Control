# LQR 与 MPC

两者都用模型预测系统行为，并在误差与控制量之间权衡。LQR 离线或在线求得反馈增益；MPC 在每个周期求解带约束的优化问题。

## 横向误差模型

定义质心横向误差 $e_1$（车在路径左侧为正）和航向误差 $e_2=\psi-\psi_{ref}$，状态 $\mathbf x=[e_1,\dot e_1,e_2,\dot e_2]^\top$。由[二自由度动力学模型](../modeling/dynamics)得到：

$$
\dot{\mathbf x}=A\mathbf x+B_1\delta+B_2\dot\psi_{ref},\qquad \dot\psi_{ref}=v_x\kappa
$$

$$
A=\begin{bmatrix}
0&1&0&0\\
0&-\frac{C_f+C_r}{mv_x}&\frac{C_f+C_r}{m}&-\frac{l_fC_f-l_rC_r}{mv_x}\\
0&0&0&1\\
0&-\frac{l_fC_f-l_rC_r}{I_zv_x}&\frac{l_fC_f-l_rC_r}{I_z}&-\frac{l_f^2C_f+l_r^2C_r}{I_zv_x}
\end{bmatrix}
$$

$$
B_1=\begin{bmatrix}0\\\frac{C_f}{m}\\0\\\frac{l_fC_f}{I_z}\end{bmatrix},\qquad
B_2=\begin{bmatrix}0\\-\frac{l_fC_f-l_rC_r}{mv_x}-v_x\\0\\-\frac{l_f^2C_f+l_r^2C_r}{I_zv_x}\end{bmatrix}
$$

注意这里的 $e_1$ 与 Stanley 公式中 $e$ 的符号方向相反。

## LQR

将模型离散化为 $(A_d,B_d)$，最小化：

$$
J=\sum_{k=0}^{\infty}\mathbf x_k^\top Q\mathbf x_k+R\,\delta_k^2
$$

解离散代数 Riccati 方程得到 $P$，再求增益：

$$
P=Q+A_d^\top PA_d-A_d^\top PB_d(R+B_d^\top PB_d)^{-1}B_d^\top PA_d
$$

$$
K=(R+B_d^\top PB_d)^{-1}B_d^\top PA_d,\qquad
\delta=-K\mathbf x+\delta_{ff}
$$

弯道中 $\dot\psi_{ref}\neq0$，只靠反馈会有稳态误差，因此需要前馈 $\delta_{ff}$。最简单的近似是 $\delta_{ff}=L\kappa+K_{us}v_x^2\kappa$，它没有补偿反馈项中的稳态航向误差。

$A$ 随 $v_x$ 变化，常见做法是按速度预先计算一组 $K$ 并插值。

## MPC

$$
\min_{\mathbf u}\ \sum_{k=0}^{N-1}\left(\|\mathbf x_k-\mathbf x_k^{ref}\|_Q^2+\|\mathbf u_k\|_R^2+\|\Delta\mathbf u_k\|_S^2\right)+\|\mathbf x_N-\mathbf x_N^{ref}\|_P^2
$$

$$
\text{s.t.}\quad \mathbf x_{k+1}=f(\mathbf x_k,\mathbf u_k),\quad
|\delta_k|\le\delta_{max},\quad |\Delta\delta_k|\le\dot\delta_{max}\Delta t
$$

每个周期只执行第一个控制量，下一周期重新求解。线性模型加二次代价是 QP，可用 OSQP；非线性模型可用 CasADi 或 acados。

## 如何选择

| 方法 | 需要的模型 | 显式约束 | 适合 |
| --- | --- | --- | --- |
| Pure Pursuit / Stanley | 几何 | 无 | 先让小车跑起来，低速 |
| LQR | 线性 | 无 | 模型已辨识、算力有限 |
| MPC | 线性或非线性 | 有 | 接近转角、速度或附着极限 |

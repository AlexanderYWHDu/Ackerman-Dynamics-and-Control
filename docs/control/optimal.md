# LQR and MPC

Both methods use a model to predict the system and trade tracking error against control effort. LQR computes a feedback gain in advance. MPC solves a constrained optimization problem at every control step.

## Lateral error model

The [dynamic model](../modeling/dynamics) describes $v_y$ and $r$, but a tracking controller needs errors relative to a path. Let the path have heading $\psi_{ref}$ and curvature $\kappa$, and define

- $e_1$: lateral position of the CG relative to the path, positive to the left, and
- $e_2=\psi-\psi_{ref}$: heading error.

::: warning Sign conventions
$e_1$ and $e_2$ measure the car relative to the path. In the [Stanley](./tracking#stanley) derivation, $e$ and $\psi_e$ measure the path relative to the car, so their signs are opposite.
:::

### Changing variables

The velocity component perpendicular to the path is $v_y\cos e_2+v_x\sin e_2$. For small $e_2$:

$$
\dot e_1=v_y+v_xe_2,\qquad \dot e_2=r-\dot\psi_{ref},\qquad \dot\psi_{ref}=v_x\kappa
$$

Solve for the original states:

$$
v_y=\dot e_1-v_xe_2,\qquad r=\dot e_2+\dot\psi_{ref}
$$

Differentiating $\dot e_1$ with constant $v_x$ gives $\ddot e_1=\dot v_y+v_x\dot e_2$. Insert the expression for $\dot v_y$ from the dynamic model and replace $v_y$ and $r$:

$$
\begin{aligned}
\ddot e_1={}&-\frac{C_f+C_r}{mv_x}(\dot e_1-v_xe_2)
-\Big(\frac{l_fC_f-l_rC_r}{mv_x}+v_x\Big)(\dot e_2+\dot\psi_{ref})\\
&+\frac{C_f}{m}\delta+v_x\dot e_2
\end{aligned}
$$

The two $v_x\dot e_2$ terms cancel. The yaw equation follows from $\ddot e_2=\dot r-\ddot\psi_{ref}$ in the same way, where $\ddot\psi_{ref}$ is neglected because curvature changes slowly.

### Result

With $\mathbf x=[e_1,\dot e_1,e_2,\dot e_2]^\top$, collecting terms gives

$$
\dot{\mathbf x}=A\mathbf x+B_1\delta+B_2\dot\psi_{ref}
\tag{1}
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

### Discretization

If $\delta$ is held constant over a period $\Delta t$, the exact solution of (1), ignoring $\dot\psi_{ref}$, is

$$
\mathbf x_{k+1}=A_d\mathbf x_k+B_d\delta_k,\qquad
A_d=e^{A\Delta t},\qquad B_d=\int_0^{\Delta t}e^{A\sigma}d\sigma\,B_1
$$

Both come from one matrix exponential, which avoids inverting the singular matrix $A$:

$$
\exp\!\left(\begin{bmatrix}A&B_1\\0&0\end{bmatrix}\Delta t\right)=\begin{bmatrix}A_d&B_d\\0&1\end{bmatrix}
$$

## LQR

### Problem

Choose the input sequence that minimizes

$$
J=\sum_{k=0}^{\infty}\big(\mathbf x_k^\top Q\mathbf x_k+\mathbf u_k^\top R\,\mathbf u_k\big),\qquad
\mathbf x_{k+1}=A_d\mathbf x_k+B_d\mathbf u_k
$$

with $Q\succeq0$ and $R\succ0$. Here $\mathbf u=\delta$ is a scalar, but the derivation is the same for any number of inputs.

### Derivation by dynamic programming

Let $V(\mathbf x)$ be the lowest achievable cost starting from $\mathbf x$. Bellman's principle says that an optimal first step must be followed by optimal behavior:

$$
V(\mathbf x)=\min_{\mathbf u}\big[\mathbf x^\top Q\mathbf x+\mathbf u^\top R\mathbf u+V(A_d\mathbf x+B_d\mathbf u)\big]
$$

Try the quadratic form $V(\mathbf x)=\mathbf x^\top P\mathbf x$ with $P=P^\top\succeq0$. The bracket becomes

$$
\mathbf x^\top(Q+A_d^\top PA_d)\mathbf x+2\mathbf u^\top B_d^\top PA_d\mathbf x+\mathbf u^\top(R+B_d^\top PB_d)\mathbf u
$$

This is a convex quadratic in $\mathbf u$. Setting its gradient to zero gives

$$
2B_d^\top PA_d\mathbf x+2(R+B_d^\top PB_d)\mathbf u=0
$$

$$
\boxed{\ \mathbf u=-K\mathbf x,\qquad K=(R+B_d^\top PB_d)^{-1}B_d^\top PA_d\ }
$$

The optimal control is linear state feedback. Substituting it back, the bracket must equal $\mathbf x^\top P\mathbf x$ for every $\mathbf x$, which gives the discrete algebraic Riccati equation:

$$
\boxed{\ P=Q+A_d^\top PA_d-A_d^\top PB_d(R+B_d^\top PB_d)^{-1}B_d^\top PA_d\ }
$$

To solve it, start from $P=Q$ and apply the right-hand side repeatedly. Each iteration extends the horizon by one step. It converges to the stabilizing solution when $(A_d,B_d)$ is stabilizable and $(A_d,Q^{1/2})$ is detectable.

### Closed-loop stability

Along the closed loop, the Bellman equation gives

$$
V(\mathbf x_{k+1})-V(\mathbf x_k)=-\mathbf x_k^\top(Q+K^\top RK)\mathbf x_k\le0
$$

So the optimal cost is a Lyapunov function. Under the detectability condition above, the state converges to zero.

### Feedforward in curves

The term $B_2\dot\psi_{ref}$ in (1) is a constant disturbance in a steady turn, and feedback alone leaves an error. Use $\delta=-K\mathbf x+\delta_{ff}$ and find the $\delta_{ff}$ that gives $e_1=0$.

In a steady turn, $\dot e_1=\dot e_2=0$. The heading error then follows from $\dot e_1=v_y+v_xe_2=0$:

$$
e_{2,ss}=-\frac{v_y}{v_x}
$$

The rear slip angle gives $v_y$. By definition, $\alpha_r=-(v_y-l_rr)/v_x$, and the [steady-state force balance](../modeling/dynamics#steady-state-cornering) gives $\alpha_r=\frac{ml_f}{LC_r}v_x^2\kappa$. With $r=v_x\kappa$:

$$
e_{2,ss}=-l_r\kappa+\frac{ml_f}{LC_r}v_x^2\kappa
$$

No steering input can remove this heading error, because the CG must slip sideways for the rear tires to produce force. The turn itself needs the angle $\delta_{ss}=L\kappa+K_{us}v_x^2\kappa$. Setting $e_1=0$ in $\delta_{ss}=-k_1e_1-k_3e_{2,ss}+\delta_{ff}$, where $k_1$ and $k_3$ are the first and third entries of $K$:

$$
\boxed{\ \delta_{ff}=L\kappa+K_{us}v_x^2\kappa+k_3\,e_{2,ss}\ }
$$

Leaving out the last term produces a constant lateral offset of $-k_3e_{2,ss}/k_1$.

### Implementation notes

- $A$ depends on $v_x$. Compute $K$ for a grid of speeds and interpolate.
- A starting point for the weights is Bryson's rule: set each diagonal entry to $1/(\text{largest acceptable value})^2$.
- LQR ignores steering limits. If the command saturates often, the optimality and stability results above no longer apply.

## MPC

MPC solves a finite-horizon version of the same problem online and includes the constraints explicitly.

### Linearized prediction model

Take a nonlinear model $\mathbf x_{k+1}=f(\mathbf x_k,\mathbf u_k)$, such as the [discretized bicycle model](../modeling/kinematics#discretization). A first-order expansion about a reference $(\bar{\mathbf x}_k,\bar{\mathbf u}_k)$ gives an affine model:

$$
\mathbf x_{k+1}\approx A_k\mathbf x_k+B_k\mathbf u_k+\mathbf c_k,\qquad
\mathbf c_k=f(\bar{\mathbf x}_k,\bar{\mathbf u}_k)-A_k\bar{\mathbf x}_k-B_k\bar{\mathbf u}_k
$$

For $\mathbf x=[x,y,\psi]^\top$, $\mathbf u=[v,\delta]^\top$ and forward Euler, the Jacobians are

$$
A_k=\begin{bmatrix}1&0&-\bar v\sin\bar\psi\,\Delta t\\0&1&\bar v\cos\bar\psi\,\Delta t\\0&0&1\end{bmatrix},\qquad
B_k=\begin{bmatrix}\cos\bar\psi\,\Delta t&0\\\sin\bar\psi\,\Delta t&0\\\frac{\tan\bar\delta}{L}\Delta t&\frac{\bar v}{L\cos^2\bar\delta}\Delta t\end{bmatrix}
$$

### From MPC to a quadratic program

Applying the model repeatedly expresses every predicted state in terms of the current state and the inputs. For constant $A_d,B_d$ and no affine term:

$$
\mathbf x_k=A_d^k\mathbf x_0+\sum_{j=0}^{k-1}A_d^{k-1-j}B_d\mathbf u_j
$$

Stack $X=[\mathbf x_1;\dots;\mathbf x_N]$ and $U=[\mathbf u_0;\dots;\mathbf u_{N-1}]$ to write this as $X=\mathcal A\mathbf x_0+\mathcal BU$:

$$
\mathcal A=\begin{bmatrix}A_d\\A_d^2\\\vdots\\A_d^N\end{bmatrix},\qquad
\mathcal B=\begin{bmatrix}B_d&0&\cdots&0\\A_dB_d&B_d&\cdots&0\\\vdots&\vdots&\ddots&\vdots\\A_d^{N-1}B_d&A_d^{N-2}B_d&\cdots&B_d\end{bmatrix}
$$

With $\bar Q=\operatorname{diag}(Q,\dots,Q,P)$ and $\bar R=\operatorname{diag}(R,\dots,R)$, the cost $X^\top\bar QX+U^\top\bar RU$ becomes, up to a constant,

$$
\boxed{\ \min_U\ \tfrac12U^\top HU+\mathbf g^\top U,\qquad
H=2(\mathcal B^\top\bar Q\mathcal B+\bar R),\quad
\mathbf g=2\mathcal B^\top\bar Q\mathcal A\mathbf x_0\ }
$$

$H$ is positive definite because $\bar R\succ0$, so the problem is convex and has a unique solution. Tracking a reference or using an affine model only changes $\mathbf g$.

Steering angle and rate limits are linear in $U$:

$$
|\delta_k|\le\delta_{max},\qquad |\delta_k-\delta_{k-1}|\le\dot\delta_{max}\Delta t
$$

The result is a quadratic program, which OSQP solves quickly. A penalty on $\Delta\mathbf u_k=\mathbf u_k-\mathbf u_{k-1}$ is also quadratic in $U$ and gives smoother steering. For a nonlinear model, sequential quadratic programming repeats this linearize-and-solve step. CasADi and acados provide implementations.

### Receding horizon and terminal cost

Only $\mathbf u_0$ is applied. At the next step the problem is solved again from the new measurement, which is what provides feedback.

The terminal weight $P$ stands for everything after the horizon. If it is the Riccati solution from the LQR section, then

$$
\mathbf x_N^\top P\mathbf x_N=\min\sum_{k=N}^{\infty}\big(\mathbf x_k^\top Q\mathbf x_k+\mathbf u_k^\top R\mathbf u_k\big)
$$

The finite-horizon cost then equals the infinite-horizon cost whenever no constraint is active after step $N$. If no constraint is active at all, MPC returns exactly $\mathbf u_0=-K\mathbf x_0$. LQR is therefore MPC without constraints. With a small or missing terminal weight, a short horizon can give an unstable loop.

## Choosing a method

| Method | Model needed | Explicit constraints | Suited to |
| --- | --- | --- | --- |
| Pure Pursuit / Stanley | Geometry | No | Getting the car running, low speed |
| LQR | Linear | No | Identified model, limited computing power |
| MPC | Linear or nonlinear | Yes | Operating near steering, speed or grip limits |

# Optimal Steering with LQR

<script setup>
import PathErrorFigure from '../.vitepress/demos/PathErrorFigure.vue'
import CostDemo from '../.vitepress/demos/CostDemo.vue'
import LqrDemo from '../.vitepress/demos/LqrDemo.vue'
import CurveDemo from '../.vitepress/demos/CurveDemo.vue'
</script>

[Pure Pursuit and Stanley](./tracking) ignore the forces between the tires and the road. This page uses the [dynamic model](../modeling/dynamics), which includes them. It has four states when we add the position relative to a path, and then a new question comes up: how do you choose four feedback gains?

You could choose the eigenvalues, as on the [linear systems page](../background/linear-systems#feedback). But what are good values for four eigenvalues? The **linear quadratic regulator** (LQR) asks an easier question: how much does an error cost, and how much does steering cost? From that, it computes the gains that keep the total cost as low as possible.

The page has two parts. First we rewrite the car model in terms of the errors relative to the path. Then we derive the LQR and apply it.

## The car model with path errors {#lateral-error-model}

The dynamic model has the states $v_y$ and $r$. A controller that follows a path cares about two other quantities:

- $e_1$, how far the center of gravity (CG) is to the left of the path, and
- $e_2=\psi-\psi_{ref}$, how far the car points to the left of the path direction $\psi_{ref}$.

<PathErrorFigure />

::: warning Different signs than for Stanley
$e_1$ and $e_2$ measure the car relative to the path. The Stanley errors $e$ and $\psi_e$ measure the path relative to the car, so they have the opposite signs.
:::

### How the errors change {#changing-variables}

The CG moves with $v_x$ along the car and with $v_y$ to its left. The car is turned by $e_2$ relative to the path, so the velocity perpendicular to the path is $v_x\sin e_2+v_y\cos e_2$. If the angle is small, this is

$$
\dot e_1=v_y+v_xe_2
\tag{1}
$$

The heading error changes when the car turns, and also when the path turns. On a path with the curvature $\kappa$, the path direction changes at the rate $\dot\psi_{ref}=v_x\kappa$. So

$$
\dot e_2=r-\dot\psi_{ref}
\tag{2}
$$

### The new state {#result}

Take $\mathbf x=[e_1,\dot e_1,e_2,\dot e_2]^\top$ as the state. It contains the same information as the position, the heading, $v_y$ and $r$, because (1) and (2) can be solved for the old states:

$$
v_y=\dot e_1-v_xe_2,\qquad r=\dot e_2+\dot\psi_{ref}
$$

Now insert these into the dynamic model. For the first equation, differentiate (1) with a constant $v_x$, which gives $\ddot e_1=\dot v_y+v_x\dot e_2$. The model provides $\dot v_y$. For the second, differentiate (2). If the curvature changes slowly, $\ddot e_2\approx\dot r$. The result has the form

$$
\dot{\mathbf x}=A\mathbf x+B_1\delta+B_2\dot\psi_{ref}
\tag{3}
$$

with

$$
A=\begin{bmatrix}
0&1&0&0\\[1ex]
0&-\dfrac{C_f+C_r}{mv_x}&\dfrac{C_f+C_r}{m}&-\dfrac{\Gamma}{mv_x}\\[2ex]
0&0&0&1\\[1ex]
0&-\dfrac{\Gamma}{I_zv_x}&\dfrac{\Gamma}{I_z}&-\dfrac{\Theta}{I_zv_x}
\end{bmatrix},\qquad
\begin{aligned}
\Gamma&=l_fC_f-l_rC_r\\
\Theta&=l_f^2C_f+l_r^2C_r
\end{aligned}
$$

$$
B_1=\begin{bmatrix}0\\[1ex]\dfrac{C_f}{m}\\[2ex]0\\[1ex]\dfrac{l_fC_f}{I_z}\end{bmatrix},\qquad
B_2=\begin{bmatrix}0\\[1ex]-\dfrac{\Gamma}{mv_x}-v_x\\[2ex]0\\[1ex]-\dfrac{\Theta}{I_zv_x}\end{bmatrix}
$$

::: details The algebra in full
The dynamic model is

$$
\dot v_y=-\frac{C_f+C_r}{mv_x}v_y-\Big(\frac{\Gamma}{mv_x}+v_x\Big)r+\frac{C_f}{m}\delta,\qquad
\dot r=-\frac{\Gamma}{I_zv_x}v_y-\frac{\Theta}{I_zv_x}r+\frac{l_fC_f}{I_z}\delta
$$

Insert $v_y$ and $r$ into the first equation and add $v_x\dot e_2$:

$$
\ddot e_1=-\frac{C_f+C_r}{mv_x}(\dot e_1-v_xe_2)
-\Big(\frac{\Gamma}{mv_x}+v_x\Big)(\dot e_2+\dot\psi_{ref})
+\frac{C_f}{m}\delta+v_x\dot e_2
$$

The two terms with $v_x\dot e_2$ cancel. What remains, sorted by $\dot e_1$, $e_2$, $\dot e_2$, $\delta$ and $\dot\psi_{ref}$, is the second row of (3). The second equation gives

$$
\ddot e_2=-\frac{\Gamma}{I_zv_x}(\dot e_1-v_xe_2)-\frac{\Theta}{I_zv_x}(\dot e_2+\dot\psi_{ref})+\frac{l_fC_f}{I_z}\delta
$$

which is the fourth row.
:::

The first and the third row only say that $\dot e_1$ is the derivative of $e_1$, and the same for $e_2$. In the other two, the column of $e_2$ is new compared with the dynamic model. Its entries are $(C_f+C_r)/m$ and $\Gamma/I_z$. If the car points away from the path although its offset does not change ($\dot e_1=0$), it moves in a direction in which it does not point. The tires then slip, push the car sideways and turn it.

::: tip Example
For the example car at 2 m/s,

$$
A=\begin{bmatrix}0&1&0&0\\0&-62.5&125&0.4\\0&0&0&1\\0&22.5&-45&-84.4\end{bmatrix},\qquad
B_1=\begin{bmatrix}0\\60\\0\\540\end{bmatrix}
$$

The eigenvalues are $0$, $0$, $-64$ and $-83$ 1/s. The last two are those of the dynamic model. The two zeros belong to the position: without steering, nothing brings the car back to the path.
:::

### One step on the computer {#discretization}

The controller runs in steps, here $\Delta t=20$ ms, and holds the steering angle constant in between. From now on we use the discrete model

$$
\mathbf x_{k+1}=A_d\mathbf x_k+B_d\delta_k
$$

with $A_d$ and $B_d$ from the [matrix exponential](../background/linear-systems#the-exact-way-the-matrix-exponential). The path term $B_2\dot\psi_{ref}$ is left out for now and returns in the section on [curves](#feedforward-in-curves).

::: details How to compute both matrices at once
Treat the constant input as an additional state that never changes:

$$
\frac{d}{dt}\begin{bmatrix}\mathbf x\\\delta\end{bmatrix}=\begin{bmatrix}A&B_1\\0&0\end{bmatrix}\begin{bmatrix}\mathbf x\\\delta\end{bmatrix}
\quad\Longrightarrow\quad
\exp\!\left(\begin{bmatrix}A&B_1\\0&0\end{bmatrix}\Delta t\right)=\begin{bmatrix}A_d&B_d\\0&1\end{bmatrix}
$$

A library function for the matrix exponential then gives $A_d$ and $B_d$ together.
:::

## Deriving the LQR {#lqr}

### What "optimal" means {#problem}

Let the car start with some error. Every later step has two costs: one for the error that is still there and one for the steering that is used. With a single state $x$ and a single input $u$, add them up like this:

$$
J=\sum_{k=0}^{\infty}\big(Q\,x_k^2+R\,u_k^2\big)
$$

$Q$ is the price of an error and $R$ the price of control. The squares make large values expensive and small ones almost free, and they treat both signs alike.

With several states, the price is a matrix $Q$. In practice it is almost always diagonal, and then $\mathbf x^\top Q\mathbf x$ is short for

$$
\mathbf x^\top Q\mathbf x=q_1e_1^2+q_2\dot e_1^2+q_3e_2^2+q_4\dot e_2^2
$$

So the problem is

$$
\min_{\mathbf u_0,\mathbf u_1,\dots}\ \sum_{k=0}^{\infty}\big(\mathbf x_k^\top Q\mathbf x_k+\mathbf u_k^\top R\,\mathbf u_k\big),\qquad
\mathbf x_{k+1}=A_d\mathbf x_k+B_d\mathbf u_k
\tag{4}
$$

No price may be negative, and steering must cost something, so all $q_i\ge0$ and $R>0$.

### An example with one state

Take the simplest system there is, $x_{k+1}=x_k+u_k$: in every step, you can move $x$ by $u$. Use the feedback $u=-Kx$ and start at $x_0=1$. Then $x_k=(1-K)^k$, and the cost is a geometric series:

$$
J=\sum_{k=0}^\infty(Q+RK^2)(1-K)^{2k}=\frac{Q+RK^2}{1-(1-K)^2}
$$

A small gain leaves the error there for a long time. A large gain uses a lot of control. The best gain lies in between. (The series only has a finite sum for $0<K<2$. For other gains, the error does not decay, and the cost is infinite.)

<CostDemo />

Make control cheap, and the best gain approaches 1, which removes the error in a single step. Make it expensive, and the controller becomes patient. Only the ratio $Q/R$ matters, because multiplying both prices by the same number does not move the minimum.

With four gains, you cannot find the minimum by looking at a curve. We need a method.

### The trick: start at the end {#derivation-by-dynamic-programming}

Suppose that somebody already knows the lowest possible cost from every state $x$ onward. Call it $V(x)$, the **cost-to-go**. Then today's decision is easy. Try every $u$, add what it costs now to what it costs afterward, and take the best:

$$
V(x)=\min_u\big[\,\underbrace{Qx^2+Ru^2}_{\text{now}}+\underbrace{V(x_{next})}_{\text{later}}\,\big]
\tag{5}
$$

This is called the **Bellman equation**, and the method is called dynamic programming. We do not know $V$ yet, but we can build it step by step from the end.

Stay with $x_{next}=x+u$ and $Q=R=1$. If this is the last step, control is useless, so $u=0$ and $V_0(x)=x^2$. With one more step to go,

$$
V_1(x)=\min_u\big[x^2+u^2+(x+u)^2\big]
$$

Set the derivative to zero: $2u+2(x+u)=0$, so $u=-\frac12x$. Insert it, and $V_1(x)=(1+\frac14+\frac14)x^2=1.5\,x^2$. This is again a number times $x^2$. So write $V(x)=Px^2$ and repeat the same calculation with a general $P$:

$$
2u+2P(x+u)=0
\;\Longrightarrow\;
u=-\frac{P}{1+P}\,x,
\qquad
P_{new}=1+\frac{P}{1+P}
$$

| Steps to go | 0 | 1 | 2 | 3 | 4 | many |
| --- | --- | --- | --- | --- | --- | --- |
| $P$ | 1 | 1.5 | 1.6 | 1.615 | 1.618 | 1.618 |

After a few steps, $P$ no longer changes. If the end is far away, it does not matter how far, and the best gain is the same at every step: $K=\frac{1.618}{2.618}=0.618$. That is the green point in the demo for $R=1$.

### The same with matrices

For several states, $V(\mathbf x)=\mathbf x^\top P\mathbf x$ with a symmetric matrix $P$. Insert this and $\mathbf x_{next}=A_d\mathbf x+B_d\mathbf u$ into (5). The bracket becomes

$$
\mathbf x^\top(Q+A_d^\top PA_d)\mathbf x+2\,\mathbf u^\top B_d^\top PA_d\mathbf x+\mathbf u^\top(R+B_d^\top PB_d)\mathbf u
$$

We need the $\mathbf u$ with the lowest value, so set the derivative with respect to $\mathbf u$ to zero. The rules look like those for numbers. The derivative of $\mathbf u^\top\mathbf b$ is $\mathbf b$, like that of $ub$. For a symmetric $M$, the derivative of $\mathbf u^\top M\mathbf u$ is $2M\mathbf u$, like that of $Mu^2$. This gives

$$
2B_d^\top PA_d\mathbf x+2(R+B_d^\top PB_d)\mathbf u=\mathbf0
$$

$$
\boxed{\ \mathbf u=-K\mathbf x,\qquad K=(R+B_d^\top PB_d)^{-1}B_d^\top PA_d\ }
$$

The best controller is a linear state feedback. We did not assume this. It is a result.

Insert $\mathbf u$ back into the bracket to get the cost with one more step to go. It has the form $\mathbf x^\top P_{new}\mathbf x$ again. When $P$ no longer changes, it satisfies the **Riccati equation**:

$$
\boxed{\ P=Q+A_d^\top PA_d-A_d^\top PB_d(R+B_d^\top PB_d)^{-1}B_d^\top PA_d\ }
\tag{6}
$$

To solve it, do what the table does. Start with $P=Q$, compute the right side, use it as the new $P$, and repeat until nothing changes. For the scalar example, with all matrices equal to 1, (6) is $P=1+P-\frac{P^2}{1+P}=1+\frac{P}{1+P}$, as above.

::: details Inserting the control step by step
Write $S=R+B_d^\top PB_d$, so that $K=S^{-1}B_d^\top PA_d$, or $B_d^\top PA_d=SK$. With $\mathbf u=-K\mathbf x$, the two terms that contain $\mathbf u$ become

$$
2\,\mathbf u^\top B_d^\top PA_d\mathbf x+\mathbf u^\top S\mathbf u
=-2\,\mathbf x^\top K^\top SK\mathbf x+\mathbf x^\top K^\top SK\mathbf x
=-\mathbf x^\top K^\top SK\mathbf x
$$

Since $S$ is symmetric, $K^\top SK=A_d^\top PB_dS^{-1}B_d^\top PA_d$. Together with the first term $\mathbf x^\top(Q+A_d^\top PA_d)\mathbf x$, this is the right side of (6).
:::

::: details When does this work?
Two conditions are needed. They hold for the car when $q_1>0$.

- **Stabilizable:** the input can influence every state component that would not decay by itself. If something grows and the steering cannot reach it, no controller helps.
- **Detectable:** everything that does not decay by itself also shows up in the cost. If $q_1=0$, an offset would cost nothing, and the controller would see no reason to remove it.

Under these conditions, the iteration converges, and the closed loop is stable.
:::

### Why the result is stable {#closed-loop-stability}

Along the path of the controlled system, (5) says that the cost-to-go drops in every step by what was just paid:

$$
V(\mathbf x_{k+1})=V(\mathbf x_k)-\mathbf x_k^\top Q\mathbf x_k-\mathbf u_k^\top R\,\mathbf u_k
$$

Think of $V$ as the money that is left. It never becomes negative, and it shrinks whenever there is an error with a price. It cannot go on paying forever, so what is paid must go to zero, and with it every error that has a price. The states without a price follow, because the condition "detectable" above says that nothing can stay large without showing up in the cost. A positive function that keeps decreasing until the system is at rest is called a **Lyapunov function**. It proves stability without computing any eigenvalue.

## Choosing the weights

The prices $q_i$ and $R$ have units, and raw numbers mean little. A good starting point is **Bryson's rule**. Decide for each quantity which value is just acceptable, and set

$$
\text{weight}=\frac{1}{(\text{acceptable value})^2}
$$

Then every quantity costs 1 when it reaches its acceptable value, and they become comparable.

::: tip Example
For the example car at 2 m/s, accept an offset of 0.1 m, a heading error of 0.2 rad and a steering angle of 20° (0.35 rad). The two rates get no price of their own. This gives $q_1=100$, $q_3=25$ and $R=8.2$, with $q_2=q_4=0$, and the Riccati equation gives

$$
K=\begin{bmatrix}3.02&0.054&1.67&0.019\end{bmatrix}
$$

Each centimeter of offset adds 1.7° of steering, and each degree of heading error adds another 1.7°. From an offset of 10 cm, the first command is 17°, and the car is within 1 cm of the path after 0.6 s.
:::

<LqrDemo />

A smaller acceptable offset brings the car back to the path sooner and makes the steering more violent. A smaller acceptable steering angle does the opposite. The names are only a guide: LQR does not treat them as limits.

In Python, SciPy does all of this in a few lines:

```python
import numpy as np
from scipy.linalg import expm, solve_discrete_are

def lqr_gain(A, B, Q, R, dt):
    n, m = B.shape
    M = expm(np.block([[A, B], [np.zeros((m, n + m))]]) * dt)
    Ad, Bd = M[:n, :n], M[:n, n:]
    P = solve_discrete_are(Ad, Bd, Q, R)
    return np.linalg.solve(R + Bd.T @ P @ Bd, Bd.T @ P @ Ad)
```

## Feedforward in curves

In a curve, the term $B_2\dot\psi_{ref}$ in (3) is not zero. It pushes on the system all the time, like a slope pushes on the [speed controller](./speed#why-proportional-control-is-not-enough). The feedback $-K\mathbf x$ then settles at a constant error, because it only steers if there is an error. The remedy is also the same. Add the steering angle that the curve needs:

$$
\delta=-K\mathbf x+\delta_{ff}
$$

Which $\delta_{ff}$ leads to $e_1=0$? Look at a steady turn, where nothing changes and $\dot e_1=\dot e_2=0$.

**The steering angle of the turn** is known from [steady-state cornering](../modeling/dynamics#steady-state-cornering). Written with the curvature $\kappa$ instead of the turning radius, and with $a_y=v_x^2\kappa$, it is

$$
\delta_{ss}=L\kappa+K_{us}v_x^2\kappa
$$

**The heading error** does not become zero. By (1), $\dot e_1=0$ requires $e_2=-v_y/v_x$. In a turn, the CG moves slightly sideways ($v_y\ne0$), so the car cannot point exactly along the path. The slip angle of the rear tires gives $v_y$. By definition, $\alpha_r=-(v_y-l_rr)/v_x$, and with $r=v_x\kappa$ this becomes $e_2=\alpha_r-l_r\kappa$. The page on dynamics gives $\alpha_r=\frac{ml_f}{LC_r}a_y$, so

$$
e_{2,ss}=\frac{ml_f}{LC_r}v_x^2\kappa-l_r\kappa
$$

At low speed, the second term wins, and the car points slightly to the outside of the curve. At high speed, the first one wins. The rear slides outward, and the car points to the inside.

**Put them together.** The feedback reacts to this heading error although it is unavoidable. In the steady turn with $e_1=0$, the total angle is $\delta_{ss}=-k_3e_{2,ss}+\delta_{ff}$, where $k_3$ is the third entry of $K$. So the feedforward must also cancel this reaction:

$$
\boxed{\ \delta_{ff}=L\kappa+K_{us}v_x^2\kappa+k_3\,e_{2,ss}\ }
$$

If you leave out the last term, a constant offset of $-k_3e_{2,ss}/k_1$ remains.

<CurveDemo />

::: tip Example
In the demo at 5 m/s, the car runs 3 cm wide without feedforward. With $\delta_{ss}$ alone, 0.5 cm remain, and with the complete formula, nothing. At 2 m/s, $\delta_{ss}$ alone gives a larger offset than no feedforward at all, because the two parts of the formula have opposite signs there. Leaving out both does less harm than leaving out one.
:::

## Using it on a car {#implementation-notes}

- **Speed.** $A$ depends on $v_x$, and so does $K$. Compute $K$ in advance for several speeds, and interpolate while driving.
- **Measuring the state.** $e_1$ and $e_2$ come from the localization. For the rates, use (1) and (2) with the yaw rate $r$ from the gyroscope. Differentiating a measured position would amplify its noise. $v_y$ is hard to measure, but its gain is small.
- **Steering limit.** LQR does not know that the wheels only turn by 30°. If the command often exceeds the limit, the car no longer behaves as computed. The [next page](./mpc) is about a controller that knows its limits.

## MPC

Model predictive control has its [own page](./mpc). It covers <span id="linearized-prediction-model"></span>[linearized models](./mpc#linearized-prediction-model), <span id="from-mpc-to-a-quadratic-program"></span>[the quadratic program](./mpc#from-mpc-to-a-quadratic-program), <span id="receding-horizon-and-terminal-cost"></span>[the terminal cost](./mpc#receding-horizon-and-terminal-cost) and <span id="choosing-a-method"></span>[how to choose a method](./mpc#choosing-a-method).

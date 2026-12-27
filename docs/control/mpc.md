# Model Predictive Control

<script setup>
import MpcDemo from '../.vitepress/demos/MpcDemo.vue'
import QpDemo from '../.vitepress/demos/QpDemo.vue'
</script>

[LQR](./optimal#lqr) computes a fixed gain and does not know that the wheels only turn so far. **Model predictive control** (MPC) works differently. At every step, it plans the next second or so of driving with a model, and the plan respects the limits from the start. It carries out only the first steering angle of this plan. At the next step it measures again and makes a new plan.

This is how you drive as well. You look at the road ahead, plan a little further than you can act, and keep correcting the plan.

## Why cutting off the command is not enough {#clipping}

The obvious way to respect a limit is to compute the LQR command and cut it off at the limit. The demo compares this with MPC. Both use the same model and the same cost. The car starts 50 cm left of a straight path and drives at 2 m/s.

<MpcDemo />

With a limit of 5°, the LQR car overshoots by 15 cm. Its gain was computed for a car that can turn back sharply at the last moment. This one cannot, and the controller notices too late. MPC knows this from the beginning. It starts to steer back earlier and overshoots by less than 3 cm.

Move the slider for the plan, and see how the dashed plan changes over time. Raise the limit to 20°, and the two controllers become the same. We will see why [further down](#receding-horizon-and-terminal-cost).

## Predicting with the model

The plan is a list of steering angles for the next $N$ steps, $\delta_0,\delta_1,\dots,\delta_{N-1}$. $N$ is called the **horizon**. To judge a plan, we must know where it leads and what it costs.

For the demo we use the small model from [linear systems](../background/linear-systems#from-continuous-to-discrete-time), with the offset $y$ and the heading $\psi$. At $v=2$ m/s and $\Delta t=0.1$ s it is

$$
\mathbf x_{k+1}=A_d\mathbf x_k+B_d\delta_k,\qquad
A_d=\begin{bmatrix}1&0.2\\0&1\end{bmatrix},\quad
B_d=\begin{bmatrix}0.067\\0.67\end{bmatrix}
$$

Apply the model again and again, starting at the current state $\mathbf x_0$:

$$
\begin{aligned}
\mathbf x_1&=A_d\mathbf x_0+B_d\delta_0\\
\mathbf x_2&=A_d\mathbf x_1+B_d\delta_1=A_d^2\mathbf x_0+A_dB_d\delta_0+B_d\delta_1\\
\mathbf x_3&=A_d\mathbf x_2+B_d\delta_2=A_d^3\mathbf x_0+A_d^2B_d\delta_0+A_dB_d\delta_1+B_d\delta_2
\end{aligned}
$$

Each state has a part that would happen without steering, and one part for every steering angle so far. An early angle has more time to act, so it is multiplied by more factors of $A_d$. Stack all states into one long vector $X$ and all angles into $U$:

$$
\underbrace{\begin{bmatrix}\mathbf x_1\\\mathbf x_2\\\vdots\\\mathbf x_N\end{bmatrix}}_{X}
=\underbrace{\begin{bmatrix}A_d\\A_d^2\\\vdots\\A_d^N\end{bmatrix}}_{\mathcal A}\mathbf x_0
+\underbrace{\begin{bmatrix}B_d&0&\cdots&0\\A_dB_d&B_d&\cdots&0\\\vdots&\vdots&\ddots&\vdots\\A_d^{N-1}B_d&A_d^{N-2}B_d&\cdots&B_d\end{bmatrix}}_{\mathcal B}
\underbrace{\begin{bmatrix}\delta_0\\\delta_1\\\vdots\\\delta_{N-1}\end{bmatrix}}_{U}
\tag{1}
$$

The zeros say that an angle cannot change the past. This one equation, $X=\mathcal A\mathbf x_0+\mathcal BU$, is the whole prediction. It is linear in $U$.

## From MPC to a quadratic program

The cost is the one from LQR, but only over $N$ steps:

$$
J=\sum_{k=1}^{N-1}\mathbf x_k^\top Q\mathbf x_k+\mathbf x_N^\top P_N\mathbf x_N+\sum_{k=0}^{N-1}R\,\delta_k^2
$$

The demos on this page accept an offset of 5 cm and a steering angle of 10° (0.175 rad). By [Bryson's rule](./optimal#choosing-the-weights), the offset has the price $1/0.05^2=400$, and steering has the price $R=1/0.175^2=33$. The heading has no price of its own. The last state has its own weight $P_N$. It is important, and we come back to it [below](#receding-horizon-and-terminal-cost). The cost of $\mathbf x_0$ is missing because no plan can change it.

Put the weights on the diagonals of two large matrices, $\bar Q=\operatorname{diag}(Q,\dots,Q,P_N)$ and $\bar R=\operatorname{diag}(R,\dots,R)$. Then $J=X^\top\bar QX+U^\top\bar RU$. Insert (1) and multiply out:

$$
J=U^\top(\mathcal B^\top\bar Q\mathcal B+\bar R)\,U+2\,(\mathcal B^\top\bar Q\mathcal A\mathbf x_0)^\top U+\text{terms without }U
$$

The terms without $U$ do not affect which plan is best. With the usual names and a factor of $\frac12$, the problem becomes

$$
\boxed{\ \min_U\ \tfrac12U^\top HU+\mathbf g^\top U\quad\text{with}\quad
H=2(\mathcal B^\top\bar Q\mathcal B+\bar R),\quad
\mathbf g=2\mathcal B^\top\bar Q\mathcal A\mathbf x_0\ }
\tag{2}
$$

This is a quadratic function of the $N$ steering angles. Its graph is a bowl. Because $R>0$, the bowl curves upward in every direction, so it has exactly one lowest point.

### Adding the limits

The limits are linear inequalities in $U$. The most common ones are the largest angle and the largest change per step, which depends on the speed of the servo:

$$
|\delta_k|\le\delta_{max},\qquad |\delta_k-\delta_{k-1}|\le\dot\delta_{max}\Delta t
$$

For $k=0$, $\delta_{-1}$ is the angle that is applied right now. Limits on the state work too. By (1), every predicted state is linear in $U$, so "stay less than 30 cm from the path" is also a linear inequality.

Minimizing a quadratic function under linear inequalities is called a **quadratic program** (QP). There are fast and reliable solvers for it, such as OSQP.

### What the solver does, in a picture

With only two steps, we can draw the problem. The car is 17 cm to the right of the path and points toward it by 18°, still at 2 m/s. Without a limit, the best plan is to do almost nothing now, $\delta_0=0.6°$, and then to begin turning parallel to the path with $\delta_1=-7.7°$. The rest of the turn comes after the two steps, and the weight $P_N$ accounts for it.

<QpDemo />

With a limit of 5°, the second angle is not allowed. Clipping changes only this angle to −5° and leaves the first one at 0.6°. But if you cannot steer enough later, it is better to begin now. The best plan is $\delta_0=-0.8°$, $\delta_1=-5°$. In the picture, it is the point where the smallest ellipse that reaches the square touches its edge.

This is the main difference to LQR: **a limit that matters only later already changes what the controller does now.**

## Receding horizon and terminal cost

The solver returns $N$ angles, and the car uses only the first one. Then it measures its state and solves the problem again, with a horizon that has moved forward by one step. This is where the feedback comes from. A gust of wind or an error in the model shows up in the next measurement, and the next plan reacts to it.

The horizon ends after $N$ steps, but the drive does not. In the demo, switch off the terminal cost and shorten the horizon to 2 steps. The car now swings far across the path. The cost counts only the offset. A plan of 0.2 s sees that the car is still to the left of the path, and keeps steering toward it. It does not see that the car will then cross the path at a steep angle, because that happens after the horizon ends.

The remedy is a weight $P_N$ on the last state that stands for everything after the horizon. We already know the right value. The LQR page introduced the cost-to-go $\mathbf x^\top P\mathbf x$, the lowest possible cost from a state onward. So choose $P_N=P$, the solution of the [Riccati equation](./optimal#the-same-with-matrices):

$$
\mathbf x_N^\top P\mathbf x_N=\text{lowest cost of all steps from }N\text{ to infinity, without limits}
$$

Now the short plan has the correct cost of the infinite drive, as long as no limit matters after step $N$. Two things follow:

- **If no limit matters at all, MPC is LQR.** It minimizes the same cost, so it gives the same command $\delta_0=-K\mathbf x_0$, even with a horizon of one step. In the demo with a limit of 20°, the limit acts only at the very beginning, when both controllers steer as hard as they can. After that, they agree exactly.
- **The horizon only has to cover the time in which limits matter.** In the demo with a 5° limit, 10 steps are enough. With 5 steps, the car overshoots by 5 cm, because the plan sees too late that turning back takes longer than usual.

## Nonlinear models {#linearized-prediction-model}

So far the model was linear, and the path was straight. For a real path, start with a nonlinear model $\mathbf x_{k+1}=f(\mathbf x_k,\mathbf u_k)$, such as the [bicycle model in steps of $\Delta t$](../modeling/kinematics#discretization). Then [linearize](../background/linear-systems#linearization) it. The operating point is a different one at every step $k$, namely where the car should be at that time, $(\bar{\mathbf x}_k,\bar{\mathbf u}_k)$:

$$
\mathbf x_{k+1}\approx f(\bar{\mathbf x}_k,\bar{\mathbf u}_k)+A_k(\mathbf x_k-\bar{\mathbf x}_k)+B_k(\mathbf u_k-\bar{\mathbf u}_k)
$$

Collect the constant terms in one vector $\mathbf c_k$:

$$
\mathbf x_{k+1}\approx A_k\mathbf x_k+B_k\mathbf u_k+\mathbf c_k,\qquad
\mathbf c_k=f(\bar{\mathbf x}_k,\bar{\mathbf u}_k)-A_k\bar{\mathbf x}_k-B_k\bar{\mathbf u}_k
$$

The matrices are now different at every step, and there is an additional constant. The prediction is still linear in $U$. The cost must now measure the distance from the reference instead of the distance from zero:

$$
\sum_k(\mathbf x_k-\bar{\mathbf x}_k)^\top Q(\mathbf x_k-\bar{\mathbf x}_k)+(\mathbf u_k-\bar{\mathbf u}_k)^\top R\,(\mathbf u_k-\bar{\mathbf u}_k)
$$

This is still quadratic in $U$, so the problem is still a QP, only with other numbers in $H$ and $\mathbf g$. If $\mathbf u$ contains the speed as well as the steering angle, $R$ is a $2\times2$ matrix, and $U$ has $2N$ entries.

**Example.** For $\mathbf x=[x,y,\psi]^\top$, $\mathbf u=[v,\delta]^\top$ and forward Euler, the model is

$$
f(\mathbf x,\mathbf u)=\begin{bmatrix}x+v\cos\psi\,\Delta t\\y+v\sin\psi\,\Delta t\\\psi+\frac vL\tan\delta\,\Delta t\end{bmatrix}
$$

Differentiate each row with respect to each variable:

$$
A_k=\begin{bmatrix}1&0&-\bar v\sin\bar\psi\,\Delta t\\0&1&\bar v\cos\bar\psi\,\Delta t\\0&0&1\end{bmatrix},\qquad
B_k=\begin{bmatrix}\cos\bar\psi\,\Delta t&0\\\sin\bar\psi\,\Delta t&0\\\frac{\tan\bar\delta}{L}\Delta t&\frac{\bar v}{L\cos^2\bar\delta}\Delta t\end{bmatrix}
$$

If the car is far from the reference, the linear model is wrong. Then solve the QP, linearize again around the plan it found, and repeat. This is called sequential quadratic programming (SQP). CasADi and acados are common tools for it.

MPC also has an advantage in curves. The reference for the next $N$ steps contains the curve ahead, so the controller sees it coming and can start to steer before the curve begins. LQR only reacts to the current state and the current curvature.

## Using it on a car

- **Length of the horizon.** It should be long enough to brake or to steer back to the path, typically 0.5 to 2 s. More steps make the QP larger.
- **Computing time.** The plan must be ready before the next step. Start the solver from the previous plan, shifted by one step, because the new one will be similar.
- **Delay.** If computing takes a whole step, the car has already moved on. Use the model to predict the state at the time when the command will be applied, and plan from there.
- **No solution.** Limits on the state can be impossible to satisfy, for example when the car is already 40 cm away and the limit is 30 cm. The solver then returns nothing. Allow the limit to be exceeded by an amount $s\ge0$ and add a high price for $s$ to the cost. This is called a **soft constraint**. Limits of the steering angle never have this problem.
- **Smooth steering.** Add a price for the change $\delta_k-\delta_{k-1}$. It is also quadratic in $U$.

## Choosing a method

| Method | Needs | Knows limits | Good for |
| --- | --- | --- | --- |
| [Pure Pursuit, Stanley](./tracking) | Geometry | No | Getting the car running, low speed |
| [LQR](./optimal) | Linear model | No | Higher speed with measured parameters, little computing power |
| MPC | Linear or nonlinear model | Yes | Driving near the limits of steering, speed or grip |

Start with the simplest one that does the job. A well-tuned Pure Pursuit controller often beats an MPC with a wrong model.

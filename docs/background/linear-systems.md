# Linear Systems

<script setup>
import PhasePortraitDemo from '../.vitepress/demos/PhasePortraitDemo.vue'
import LinearizationDemo from '../.vitepress/demos/LinearizationDemo.vue'
import StepSizeDemo from '../.vitepress/demos/StepSizeDemo.vue'
</script>

These notes assume that you know linear algebra, differential equations and the state-space form $\dot{\mathbf x}=A\mathbf x+B\mathbf u$. This page collects the four tools that the other pages use again and again:

1. reading stability from eigenvalues,
2. replacing a nonlinear system with a linear one,
3. choosing a feedback gain, and
4. turning a continuous model into one that a computer can step through.

If all four are familiar, continue with [kinematics](../modeling/kinematics).

## The example: staying in the middle of a road

A car drives along a straight road at a constant speed $v$. Two numbers describe where it is relative to the road:

- $y$, how far it is to the left of the center line, and
- $\psi$, the angle between its heading and the road.

These are the **states**. If you know them now and you know the steering from now on, you can predict everything that follows. The steering angle $\delta$ is the **input**, the quantity we may choose.

The car moves at speed $v$ in the direction $\psi$, so its sideways speed is $v\sin\psi$. How fast the heading turns depends on the steering. The [kinematics page](../modeling/kinematics#bicycle-model) derives that formula. Here we just use it, with $L$ for the distance between the axles:

$$
\dot y=v\sin\psi,\qquad \dot\psi=\frac vL\tan\delta
\tag{1}
$$

This system is not linear, because of the sine and the tangent. For small angles, $\sin\psi\approx\psi$ and $\tan\delta\approx\delta$, which leads to

$$
\underbrace{\begin{bmatrix}\dot y\\\dot\psi\end{bmatrix}}_{\dot{\mathbf x}}=
\underbrace{\begin{bmatrix}0&v\\0&0\end{bmatrix}}_{A}
\underbrace{\begin{bmatrix}y\\\psi\end{bmatrix}}_{\mathbf x}+
\underbrace{\begin{bmatrix}0\\v/L\end{bmatrix}}_{B}\delta
\tag{2}
$$

Read the matrices row by row. The first row says that the offset changes because of the heading, and not directly because of the steering. The second row says that the heading changes only because of the steering.

## What eigenvalues tell you

Leave the input at zero for now and look at $\dot{\mathbf x}=A\mathbf x$.

### One state

For a single state, $\dot x=\lambda x$ has the solution $x(t)=e^{\lambda t}x(0)$. It decays if $\lambda<0$ and grows if $\lambda>0$. After a time of $1/|\lambda|$, a decaying solution has dropped to $e^{-1}\approx37\%$ of its starting value. This time is called the **time constant**.

### Several states

An eigenvector $\mathbf w$ of $A$ is a direction in which the matrix only stretches: $A\mathbf w=\lambda\mathbf w$. Suppose that the system starts exactly in that direction, $\mathbf x(0)=\mathbf w$. Then $\mathbf x(t)=e^{\lambda t}\mathbf w$ is the solution, because

$$
\dot{\mathbf x}=\lambda e^{\lambda t}\mathbf w=e^{\lambda t}A\mathbf w=A\mathbf x
$$

So along an eigenvector, the system behaves like the one-state system above. If $A$ has $n$ independent eigenvectors, any starting state is a combination of them, and since the system is linear, the solutions add up:

$$
\mathbf x(0)=\sum_i c_i\mathbf w_i
\quad\Longrightarrow\quad
\mathbf x(t)=\sum_i c_i\,e^{\lambda_it}\,\mathbf w_i
$$

Each term is called a **mode**. The solution decays from every starting state only if every mode decays.

**Repeated eigenvalues.** If two eigenvalues are equal, the matrix may have only one eigenvector for them. One solution is then missing from the sum, and the missing one has the form $t\,e^{\lambda t}$, just as for a differential equation with a repeated root. For $\lambda<0$, the exponential wins against the factor $t$, and the solution still decays. For $\lambda=0$, only the factor $t$ remains, and the solution grows steadily.

### Complex eigenvalues

A real matrix can have a pair of complex eigenvalues $\lambda=\sigma\pm j\omega$. Euler's formula shows what they mean:

$$
e^{(\sigma+j\omega)t}=e^{\sigma t}(\cos\omega t+j\sin\omega t)
$$

The real part $\sigma$ sets how fast the solution grows or decays. The imaginary part $\omega$ sets how fast it oscillates, in radians per second. This gives the most important rule on this page:

::: tip Stability of a continuous linear system
$\dot{\mathbf x}=A\mathbf x$ returns to zero from every starting state if and only if every eigenvalue of $A$ has a **negative real part**.
:::

Try it. The plot in the middle has one state on each axis, so a solution becomes a curve, and time runs along that curve.

<PhasePortraitDemo />

### Stability without computing the eigenvalues

The eigenvalues are the roots of the characteristic polynomial $\det(sI-A)$. Often you only need to know whether all roots have a negative real part, and the coefficients already tell you.

**Two states.** For a $2\times2$ matrix, the polynomial is

$$
s^2-(\operatorname{tr}A)\,s+\det A
$$

If its roots are $\lambda_1$ and $\lambda_2$, then $\lambda_1+\lambda_2=\operatorname{tr}A$ and $\lambda_1\lambda_2=\det A$. The system is stable exactly when

$$
\operatorname{tr}A<0\quad\text{and}\quad\det A>0
\tag{3}
$$

To see why, take the two possible cases. If the roots are real, a positive product means that they have the same sign, and a negative sum means that this sign is negative. If they are a complex pair $\sigma\pm j\omega$, the product $\sigma^2+\omega^2$ is always positive, and the sum $2\sigma$ is negative exactly when $\sigma$ is.

**Three states.** For $a_3s^3+a_2s^2+a_1s+a_0$ with positive coefficients, the Routh criterion says that the system is stable exactly when

$$
a_2a_1>a_3a_0
\tag{4}
$$

You can find this limit yourself. When a stable system becomes unstable, a pair of roots crosses the imaginary axis, so at the limit there is a root $s=j\omega$. Insert it and separate the real and imaginary parts:

$$
a_0-a_2\omega^2=0,\qquad \omega\,(a_1-a_3\omega^2)=0
$$

The second equation gives $\omega^2=a_1/a_3$, and the first then gives $a_2a_1=a_3a_0$. The [control page](../control/tracking#why-a-short-lookahead-oscillates) uses this to find when a car starts to weave.

## Linearization

Almost nothing about a car is exactly linear. Linearization replaces a curve with its tangent, which is accurate close to the point where the two touch.

### One variable

Near a point $\delta_0$, called the **operating point**, a smooth function is approximately

$$
f(\delta)\approx f(\delta_0)+f'(\delta_0)\,(\delta-\delta_0)
$$

For $f(\delta)=\tan\delta$ at $\delta_0=0$, we have $f(0)=0$ and $f'(0)=1/\cos^20=1$. That is where $\tan\delta\approx\delta$ comes from.

<LinearizationDemo />

With the operating point at zero, the error is 1% of $\tan\delta$ at 10°, 4% at 20° and 9% at 30°. This is why many linear formulas for steering are usable even though a car's steering is not linear.

### Several variables

For a system $\dot{\mathbf x}=f(\mathbf x,\mathbf u)$, choose an operating point $(\bar{\mathbf x},\bar{\mathbf u})$ and look at the deviations $\tilde{\mathbf x}=\mathbf x-\bar{\mathbf x}$ and $\tilde{\mathbf u}=\mathbf u-\bar{\mathbf u}$. The tangent now needs the derivative of every component of $f$ with respect to every variable. These derivatives form two matrices, the **Jacobians**:

$$
A=\frac{\partial f}{\partial\mathbf x}\bigg|_{\bar{\mathbf x},\bar{\mathbf u}},\qquad
B=\frac{\partial f}{\partial\mathbf u}\bigg|_{\bar{\mathbf x},\bar{\mathbf u}},\qquad
A_{ij}=\frac{\partial f_i}{\partial x_j}
$$

Row $i$ belongs to equation $i$, and column $j$ to variable $j$. If the operating point is an equilibrium, meaning $f(\bar{\mathbf x},\bar{\mathbf u})=\mathbf0$, then $\dot{\tilde{\mathbf x}}\approx A\tilde{\mathbf x}+B\tilde{\mathbf u}$.

**Example.** For the car in (1), $f_1=v\sin\psi$ and $f_2=\frac vL\tan\delta$. The four entries of $A$ and the two of $B$ are

$$
A=\begin{bmatrix}
\partial f_1/\partial y & \partial f_1/\partial\psi\\
\partial f_2/\partial y & \partial f_2/\partial\psi
\end{bmatrix}
=\begin{bmatrix}0&v\cos\psi\\0&0\end{bmatrix},\qquad
B=\begin{bmatrix}\partial f_1/\partial\delta\\\partial f_2/\partial\delta\end{bmatrix}
=\begin{bmatrix}0\\\frac{v}{L\cos^2\delta}\end{bmatrix}
$$

At $\psi=0$ and $\delta=0$ this is exactly (2).

## Feedback

Model (2) has a repeated eigenvalue at zero with only one eigenvector, so without steering its solution can grow like $t$. That is easy to picture: an offset never goes away by itself, and a wrong heading carries the car further and further off the road. Feedback changes that by computing the input from the state:

$$
\delta=-K\mathbf x=-k_1y-k_2\psi
$$

If the car is too far left or points too far left, it steers right. Inserting this into $\dot{\mathbf x}=A\mathbf x+B\delta$ gives a new system without an input:

$$
\dot{\mathbf x}=(A-BK)\,\mathbf x,\qquad
A-BK=\begin{bmatrix}0&v\\-\frac{vk_1}{L}&-\frac{vk_2}{L}\end{bmatrix}
$$

So feedback replaces the eigenvalues of $A$ with those of $A-BK$. With the trace and determinant, the characteristic polynomial is

$$
s^2+\frac{vk_2}{L}\,s+\frac{v^2k_1}{L}
$$

By (3), the car is stable for any positive $k_1$ and $k_2$. To choose their values, compare with the standard second-order form $s^2+2\zeta\omega_ns+\omega_n^2$. The **natural frequency** $\omega_n$ sets the speed of the response, and the **damping ratio** $\zeta$ sets how much it oscillates. With $\zeta\ge1$ there is no oscillation. Matching the coefficients gives

$$
k_1=\frac{\omega_n^2L}{v^2},\qquad k_2=\frac{2\zeta\omega_nL}{v}
$$

::: tip Example
Take $L=0.3$ m, $v=1$ m/s, $\omega_n=2$ rad/s and $\zeta=1$. Then $k_1=1.2$ rad/m and $k_2=1.2$. The polynomial is $s^2+4s+4=(s+2)^2$, so both eigenvalues are $-2$.

If the car starts 30 cm to the left and parallel to the road, the first steering command is $-1.2\cdot0.3=-0.36$ rad, or 21° to the right. With the repeated eigenvalue $-2$, the offset follows $y(t)=0.3\,(1+2t)\,e^{-2t}$. It is 12 cm after one second and 3 cm after two.
:::

Here we chose the eigenvalues ourselves. [LQR](../control/optimal#lqr) chooses $K$ in a different way, by minimizing a cost.

## From continuous to discrete time

A controller runs on a computer that reads its sensors, computes and acts, for example every 20 ms. Between two steps it holds the input constant. It needs a model that jumps from one step to the next:

$$
\mathbf x_{k+1}=A_d\mathbf x_k+B_d\mathbf u_k
$$

### The simple way: forward Euler

Assume that the derivative stays the same during the step of length $\Delta t$:

$$
\mathbf x_{k+1}=\mathbf x_k+\Delta t\,(A\mathbf x_k+B\mathbf u_k)
\quad\Longrightarrow\quad
A_d=I+A\Delta t,\quad B_d=B\Delta t
$$

This is easy, but it is only an approximation, and it can go badly wrong.

### When forward Euler becomes unstable

Take the one-state system $\dot x=-ax$ with $a>0$, which always decays. Forward Euler gives

$$
x_{k+1}=(1-a\Delta t)\,x_k
$$

Every step multiplies $x$ by the same number. The result decays only if that number is between $-1$ and $1$, which means

$$
\Delta t<\frac2a
$$

<StepSizeDemo />

The same happens for every mode of a larger system. An eigenvalue $\lambda$ of $A$ becomes the factor $1+\lambda\Delta t$, and forward Euler is stable only if $|1+\lambda\Delta t|<1$ for all of them. The fastest mode sets the largest step, even if you do not care about that mode. A system with very fast and slow modes together is called **stiff**. The [tires at low speed](../modeling/dynamics#the-low-speed-limit) are an example.

In general, a discrete system $\mathbf x_{k+1}=A_d\mathbf x_k$ is stable if and only if every eigenvalue of $A_d$ has an absolute value below 1.

### The exact way: the matrix exponential

For one state, the exact step is $x_{k+1}=e^{\lambda\Delta t}x_k$. The same is true for matrices if the exponential is defined by its power series:

$$
e^{A\Delta t}=I+A\Delta t+\frac{(A\Delta t)^2}{2!}+\frac{(A\Delta t)^3}{3!}+\cdots
$$

Differentiating the series term by term gives $\frac{d}{dt}e^{At}=Ae^{At}$, so $\mathbf x(t)=e^{At}\mathbf x(0)$ solves $\dot{\mathbf x}=A\mathbf x$. Forward Euler is what remains if you stop after the second term.

A constant input $\mathbf u_k$ adds a part of its own. An input that acts at time $\sigma$ before the end of the step has a time $\sigma$ left to spread through the system, which gives

$$
A_d=e^{A\Delta t},\qquad B_d=\int_0^{\Delta t}e^{A\sigma}\,d\sigma\,B
\tag{5}
$$

**Example.** For the car model (2), $A^2=0$, so the series stops after two terms and everything can be done by hand:

$$
A_d=\begin{bmatrix}1&v\Delta t\\0&1\end{bmatrix},\qquad
B_d=\int_0^{\Delta t}\begin{bmatrix}1&v\sigma\\0&1\end{bmatrix}d\sigma\begin{bmatrix}0\\v/L\end{bmatrix}
=\begin{bmatrix}\dfrac{v^2\Delta t^2}{2L}\\[2ex]\dfrac{v\Delta t}{L}\end{bmatrix}
$$

Forward Euler has a zero in place of the first entry of $B_d$. It misses that the car already starts to move sideways during the step in which it is steered.

For larger models, use a library function such as `scipy.linalg.expm` or `scipy.signal.cont2discrete`.

## Summary

| Question | Continuous, $\dot{\mathbf x}=A\mathbf x$ | Discrete, $\mathbf x_{k+1}=A_d\mathbf x_k$ |
| --- | --- | --- |
| Stable when | Real part of every eigenvalue is negative | Absolute value of every eigenvalue is below 1 |
| One mode behaves like | $e^{\lambda t}$ | $\lambda_d^{\,k}$ |
| With feedback $\mathbf u=-K\mathbf x$ | $A-BK$ | $A_d-B_dK$ |
| Connection | | $A_d=e^{A\Delta t}$, so $\lambda_d=e^{\lambda\Delta t}$ |

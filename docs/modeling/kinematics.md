# Kinematics

A kinematic model describes how a car can move without asking which forces make it move. Everything on this page follows from two assumptions:

1. The car is a rigid body moving in a plane.
2. Every wheel rolls without slipping sideways, so the velocity of its contact point is along the wheel heading.

These hold well at low speed. The [last section](#where-the-model-breaks-down) shows when they stop holding.

## Velocity of a point on the car

Let $P=(x,y)$ be the center of the rear axle and $\psi$ the heading. The body axes, written in world coordinates, are

$$
\mathbf e_x=\begin{bmatrix}\cos\psi\\\sin\psi\end{bmatrix},\qquad
\mathbf e_y=\begin{bmatrix}-\sin\psi\\\cos\psi\end{bmatrix}
$$

Differentiating them gives $\dot{\mathbf e}_x=\dot\psi\,\mathbf e_y$ and $\dot{\mathbf e}_y=-\dot\psi\,\mathbf e_x$.

A point fixed to the car at body coordinates $(a,b)$ is at $\mathbf p=P+a\mathbf e_x+b\mathbf e_y$. Write the velocity of $P$ as $\dot P=u\,\mathbf e_x+w\,\mathbf e_y$. Then

$$
\dot{\mathbf p}=\dot P+a\dot\psi\,\mathbf e_y-b\dot\psi\,\mathbf e_x
=(u-b\dot\psi)\,\mathbf e_x+(w+a\dot\psi)\,\mathbf e_y
\tag{1}
$$

## The no-slip constraint

A wheel at $(a,b)$ steered by $\delta_w$ has its lateral direction along $(-\sin\delta_w,\cos\delta_w)$ in body axes. No sideways slip means that the velocity (1) has no component in that direction:

$$
-(u-b\dot\psi)\sin\delta_w+(w+a\dot\psi)\cos\delta_w=0
\tag{2}
$$

**Rear wheels.** Here $a=0$ and $\delta_w=0$, so (2) reduces to $w=0$. The rear-axle center moves only along the heading, with speed $u=v$. In world coordinates, this is

$$
-\dot x\sin\psi+\dot y\cos\psi=0
$$

This constraint limits velocity but not position, which is why it is called *nonholonomic*. To see that no position is ruled out, compare driving forward at two curvatures $\pm\kappa_m$. The two motions have the directions

$$
X_\pm=(\cos\psi,\ \sin\psi,\ \pm\kappa_m)^\top
$$

in $(x,y,\psi)$ space. Their span contains $\mathbf g_1=(\cos\psi,\sin\psi,0)^\top$ and $\mathbf g_2=(0,0,1)^\top$. Alternating between $\mathbf g_1$ and $\mathbf g_2$ produces net motion along their Lie bracket:

$$
[\mathbf g_1,\mathbf g_2]
=\frac{\partial\mathbf g_2}{\partial\mathbf q}\mathbf g_1-\frac{\partial\mathbf g_1}{\partial\mathbf q}\mathbf g_2
=(\sin\psi,\ -\cos\psi,\ 0)^\top
$$

That is pure sideways motion. The three vectors are linearly independent, so a car that can also reverse can reach any nearby pose. Parallel parking is this bracket in practice.

## Bicycle model

Replace the two front wheels with a single one at $(L,0)$, steered by $\delta$. With $u=v$ and $w=0$, constraint (2) becomes

$$
-v\sin\delta+L\dot\psi\cos\delta=0
$$

Solving for $\dot\psi$ completes the model, with the rear-axle center as the reference point:

$$
\boxed{\ \dot x=v\cos\psi,\qquad
\dot y=v\sin\psi,\qquad
\dot\psi=\frac{v}{L}\tan\delta\ }
\tag{3}
$$

### Turning radius and curvature

The instantaneous center of rotation (ICR) is the point with zero velocity. Setting both components of (1) to zero with $w=0$ gives

$$
a=0,\qquad b=\frac{v}{\dot\psi}=\frac{L}{\tan\delta}
$$

So the ICR lies on the line of the rear axle, at a signed distance $R=L/\tan\delta$ to the left. The path curvature is the heading change per unit of distance:

$$
\kappa=\frac{d\psi}{ds}=\frac{\dot\psi}{v}=\frac{\tan\delta}{L}=\frac1R,
\qquad
R_{min}=\frac{L}{\tan\delta_{max}}
$$

Speed cancels. Without slip, the path depends only on steering as a function of distance traveled.

## Ackermann steering geometry

Now restore both front wheels, at $(L,\pm W/2)$. Solving (2) for the angle of a wheel at $(L,b)$ and using $R=v/\dot\psi$ gives

$$
\tan\delta_w=\frac{L\dot\psi}{v-b\dot\psi}=\frac{L}{R-b}
$$

In a left turn ($R>0$) the inner wheel is the left one, at $b=+W/2$:

$$
\tan\delta_{in}=\frac{L}{R-W/2},\qquad
\tan\delta_{out}=\frac{L}{R+W/2}
$$

The inner wheel must turn more, because it is closer to the ICR. Taking reciprocals makes both expressions linear in $R$, so subtracting them removes it:

$$
\cot\delta_{out}-\cot\delta_{in}=\frac{(R+W/2)-(R-W/2)}{L}
\quad\Longrightarrow\quad
\boxed{\ \cot\delta_{out}-\cot\delta_{in}=\frac WL\ }
$$

Adding them instead gives the bicycle angle that corresponds to a measured pair of wheel angles:

$$
\cot\delta=\tfrac12(\cot\delta_{in}+\cot\delta_{out})
$$

This is the mean of the cotangents, not of the angles. A real steering linkage satisfies the Ackermann condition only approximately.

::: tip Example
For the [simulator](../control/simulator) car, $L=0.3$ m, $W=0.2$ m and $\delta=30°$. Then $R=0.520$ m, $\delta_{in}=35.6°$ and $\delta_{out}=25.8°$.
:::

## Using the center of gravity as reference

The dynamic model needs the motion of the center of gravity (CG), located at $(l_r,0)$. From (1), its velocity in body axes is $(v,\ l_r\dot\psi)$. The angle between that velocity and the heading is the sideslip angle $\beta$:

$$
\tan\beta=\frac{l_r\dot\psi}{v}=\frac{l_r}{L}\tan\delta
$$

The CG is faster than the rear axle, $v_c=v/\cos\beta$. Substituting $v=v_c\cos\beta$ and $\tan\delta=(L/l_r)\tan\beta$ into (3) gives

$$
\dot\psi=\frac{v_c\cos\beta}{L}\cdot\frac{L}{l_r}\tan\beta=\frac{v_c}{l_r}\sin\beta
$$

The CG form of the model is therefore

$$
\boxed{\ \dot x=v_c\cos(\psi+\beta),\quad
\dot y=v_c\sin(\psi+\beta),\quad
\dot\psi=\frac{v_c}{l_r}\sin\beta,\quad
\beta=\arctan\!\Big(\frac{l_r}{L}\tan\delta\Big)\ }
$$

Here $(x,y)$ is the position of the CG and $v_c$ its speed. Mixing $v$ and $v_c$ is a common source of small, persistent errors.

## Converting from $(v,\omega)$ commands

Planners written for differential-drive robots output a speed and a yaw rate. Inverting $\dot\psi=v\tan\delta/L$ gives

$$
\delta=\arctan\frac{L\omega}{v},\qquad v\neq0
$$

Because $|\delta|\le\delta_{max}$, only part of the $(v,\omega)$ plane can be reached:

$$
|\omega|\le\frac{|v|\tan\delta_{max}}{L}=\frac{|v|}{R_{min}}
$$

In particular, $v=0$ forces $\omega=0$: the car cannot turn on the spot. If the steering command is clipped, the requested $\omega$ is not achieved. Reduce $v$ as well if the curvature matters.

## Discretization

### Exact solution over one step

Hold $v$ and $\delta$ constant over $\Delta t$. Then $\omega=v\tan\delta/L$ is constant, $\psi(t)=\psi_k+\omega t$, and the position integrals have a closed form:

$$
\begin{aligned}
x_{k+1}&=x_k+\int_0^{\Delta t}v\cos(\psi_k+\omega t)\,dt
=x_k+\frac v\omega\big[\sin(\psi_k+\Delta\psi)-\sin\psi_k\big]\\
y_{k+1}&=y_k+\int_0^{\Delta t}v\sin(\psi_k+\omega t)\,dt
=y_k-\frac v\omega\big[\cos(\psi_k+\Delta\psi)-\cos\psi_k\big]
\end{aligned}
$$

with $\Delta\psi=\omega\Delta t$. These divide by $\omega$, which fails on a straight line. The sum-to-product identities remove the problem:

$$
\begin{aligned}
x_{k+1}&=x_k+v\Delta t\;\frac{\sin(\Delta\psi/2)}{\Delta\psi/2}\,\cos\!\Big(\psi_k+\frac{\Delta\psi}2\Big)\\
y_{k+1}&=y_k+v\Delta t\;\frac{\sin(\Delta\psi/2)}{\Delta\psi/2}\,\sin\!\Big(\psi_k+\frac{\Delta\psi}2\Big)
\end{aligned}
\tag{4}
$$

Geometrically, the car follows an arc of length $v\Delta t$. The chord points along the *average* heading, and the fraction is the ratio of chord length to arc length.

### Two approximations

| Method | Change to (4) | Position error per step |
| --- | --- | --- |
| Midpoint | Chord ratio set to 1 | $\approx v\Delta t\,\Delta\psi^2/24$, along the chord |
| Forward Euler | Chord ratio set to 1 and heading set to $\psi_k$ | $\approx v\Delta t\,\lvert\Delta\psi\rvert/2$, sideways |

The midpoint error comes from $\frac{\sin u}{u}=1-\frac{u^2}{6}+\cdots$ with $u=\Delta\psi/2$. The Euler error comes from using a direction that is wrong by $\Delta\psi/2$. Its sign is the same at every step of a turn, so it accumulates and pushes the simulated path outward. The simulator uses the midpoint rule.

## Where the model breaks down

Differentiate the rear-axle velocity $\dot P=v\,\mathbf e_x$:

$$
\ddot P=\dot v\,\mathbf e_x+v\dot\psi\,\mathbf e_y
\quad\Longrightarrow\quad
a_y=v\dot\psi=v^2\kappa
$$

The lateral acceleration grows with the square of the speed. It must be supplied by lateral tire forces, and a tire only produces lateral force when it slips sideways. That contradicts assumption 2. The [dynamics page](./dynamics#understeer-and-oversteer) shows that the steering angle needed for a given curvature then changes by $K_{us}a_y$. When this is no longer small compared with $L\kappa$, use the dynamic model.

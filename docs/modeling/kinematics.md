# Kinematics

<script setup>
import BodyFrameFigure from '../.vitepress/demos/BodyFrameFigure.vue'
import ChordFigure from '../.vitepress/demos/ChordFigure.vue'
import IntegrationDemo from '../.vitepress/demos/IntegrationDemo.vue'
import ParkingDemo from '../.vitepress/demos/ParkingDemo.vue'
import ReachableFigure from '../.vitepress/demos/ReachableFigure.vue'
import RotatingAxesFigure from '../.vitepress/demos/RotatingAxesFigure.vue'
import SteeringDemo from '../.vitepress/demos/SteeringDemo.vue'
import WheelFigure from '../.vitepress/demos/WheelFigure.vue'
</script>

If you set the speed and the steering angle of a car, where does it go? This page answers that question with geometry alone. It does not ask which forces are needed, which is the subject of [dynamics](./dynamics).

Everything follows from two assumptions:

1. The car is a rigid body that moves in a plane.
2. Every wheel rolls without slipping sideways.

Both hold well at low speed. The [last section](#where-the-model-breaks-down) shows when the second one fails.

::: info The example car
All examples in this chapter use a 1:10 scale car with wheelbase $L=0.3$ m (distance between the axles), track width $W=0.2$ m (distance between the left and right wheels) and a maximum steering angle of 30°.
:::

## Describing where the car is

Three numbers fix the position of the car in the plane: the coordinates $(x,y)$ of one point on it, and the direction $\psi$ in which it points. Together they are called its **pose**. As the point, we use the center of the rear axle, $P$. The reason will become clear below.

<BodyFrameFigure />

It helps to have a second set of axes that is fixed to the car. The vector $\mathbf e_x$ points forward and $\mathbf e_y$ points to the left. Both have length 1. Written in world coordinates,

$$
\mathbf e_x=\begin{bmatrix}\cos\psi\\\sin\psi\end{bmatrix},\qquad
\mathbf e_y=\begin{bmatrix}-\sin\psi\\\cos\psi\end{bmatrix}
$$

A point of the car that is $a$ ahead of $P$ and $b$ to the left of it is at

$$
\mathbf p=P+a\,\mathbf e_x+b\,\mathbf e_y
$$

For example, the left front wheel has $a=L$ and $b=W/2$. The numbers $a$ and $b$ never change, because the car is rigid. Only $P$ and the two vectors change.

## Velocity of a point on the car

Each wheel is at a different place on the car, and when the car turns, each one moves at a different velocity. We need a formula for that velocity.

### How the body axes change

When the car turns, $\mathbf e_x$ and $\mathbf e_y$ turn with it. Differentiate each component, using the chain rule because $\psi$ depends on time:

$$
\dot{\mathbf e}_x=\begin{bmatrix}-\sin\psi\\\cos\psi\end{bmatrix}\dot\psi=\dot\psi\,\mathbf e_y,\qquad
\dot{\mathbf e}_y=\begin{bmatrix}-\cos\psi\\-\sin\psi\end{bmatrix}\dot\psi=-\dot\psi\,\mathbf e_x
$$

The picture shows why. A vector of constant length can only change by turning, so its change is perpendicular to it.

<RotatingAxesFigure />

### The velocity formula

Write the velocity of $P$ in body axes as $\dot P=u\,\mathbf e_x+w\,\mathbf e_y$, so that $u$ is the forward part and $w$ the part to the left. Now differentiate $\mathbf p=P+a\mathbf e_x+b\mathbf e_y$:

$$
\dot{\mathbf p}=\dot P+a\,\dot{\mathbf e}_x+b\,\dot{\mathbf e}_y
=\dot P+a\dot\psi\,\mathbf e_y-b\dot\psi\,\mathbf e_x
$$

and collect the terms along each axis:

$$
\dot{\mathbf p}=(u-b\dot\psi)\,\mathbf e_x+(w+a\dot\psi)\,\mathbf e_y
\tag{1}
$$

Check that this agrees with experience. In a left turn, $\dot\psi>0$. A point on the left side ($b>0$) then moves forward more slowly than $P$, because it is on the inside of the turn. A point far ahead ($a>0$) swings to the left.

## The no-slip constraint

A wheel can roll along the direction in which it points. It cannot move sideways, because the tire grips the road.

<WheelFigure />

Consider a wheel at $(a,b)$ that is turned by an angle $\delta_w$ to the left relative to the car. In body axes, the wheel points along $(\cos\delta_w,\sin\delta_w)$. The direction perpendicular to that is $(-\sin\delta_w,\cos\delta_w)$. No sideways motion means that the velocity (1) has no component in this second direction, so their dot product is zero:

$$
-(u-b\dot\psi)\sin\delta_w+(w+a\dot\psi)\cos\delta_w=0
\tag{2}
$$

There is one such equation for each wheel. The rest of the page consists of solving them.

**The rear wheels** do not steer and are on the axle through $P$, so $\delta_w=0$ and $a=0$. Equation (2) reduces to

$$
w=0
$$

The center of the rear axle never moves sideways. Its velocity is simply $v$ along the heading. This is why $P$ is a convenient reference point: for a point ahead of the rear axle or behind it, the velocity does not point along the heading in a turn.

## Bicycle model

The two front wheels turn by slightly different angles, which we will compute later. For the motion of the car as a whole, it is enough to replace them with a single wheel in the middle of the front axle, at $a=L$ and $b=0$, with steering angle $\delta$. Seen from above, the car now looks like a bicycle.

Insert $u=v$, $w=0$, $a=L$ and $b=0$ into (2):

$$
-v\sin\delta+L\dot\psi\cos\delta=0
\quad\Longrightarrow\quad
\dot\psi=\frac vL\tan\delta
$$

This is the right-hand picture above. The front wheel moves forward with $v$ and sideways with $L\dot\psi$, and the ratio of the two must be $\tan\delta$.

Together with the velocity of $P$ in world coordinates, $v\,\mathbf e_x$, this completes the model:

$$
\boxed{\ \dot x=v\cos\psi,\qquad
\dot y=v\sin\psi,\qquad
\dot\psi=\frac{v}{L}\tan\delta\ }
\tag{3}
$$

It is a state-space model with the states $(x,y,\psi)$ and the inputs $(v,\delta)$. It is nonlinear, so it has the form $\dot{\mathbf x}=f(\mathbf x,\mathbf u)$ and not $A\mathbf x+B\mathbf u$. The [linear systems page](../background/linear-systems#linearization) shows how to linearize it.

::: tip Example
At $v=1$ m/s and $\delta=20°$, the example car turns at $\dot\psi=\frac{1}{0.3}\tan20°=1.21$ rad/s, which is 70° per second. A full circle takes about 5 seconds.
:::

### Turning radius and curvature

With a constant steering angle, the car drives in a circle. The center of that circle is the one point that does not move. It may lie outside the car, but we can imagine it rigidly attached. Set both parts of (1) to zero, with $u=v$ and $w=0$:

$$
v-b\dot\psi=0,\qquad a\dot\psi=0
\quad\Longrightarrow\quad
a=0,\qquad b=\frac{v}{\dot\psi}=\frac{L}{\tan\delta}
$$

So the turning center lies on the extended line of the rear axle, at the distance

$$
R=\frac{L}{\tan\delta}
$$

to the left. If $R$ is negative, it is on the right. This point is called the **instantaneous center of rotation**, or ICR.

The **curvature** $\kappa$ of a path tells how much the heading changes per meter driven. A straight line has $\kappa=0$, and a tight turn has a large $\kappa$. Heading changes by $\dot\psi$ per second and the car covers $v$ meters per second, so

$$
\kappa=\frac{\dot\psi}{v}=\frac{\tan\delta}{L}=\frac1R,
\qquad
R_{min}=\frac{L}{\tan\delta_{max}}
$$

The speed has canceled. Without slip, the shape of the path depends only on how you steer, and not on how fast you drive. For the example car, $R_{min}=0.3/\tan30°=0.52$ m.

<SteeringDemo />

## Ackermann steering geometry

In the demo, the left and right front wheels do not have the same angle. Each wheel must be perpendicular to the line from the ICR to that wheel, and the inner wheel is closer to the ICR.

To compute the angles, solve (2) for a front wheel at $(L,b)$, again with $u=v$ and $w=0$. Then divide the numerator and denominator by $\dot\psi$ and use $R=v/\dot\psi$:

$$
\tan\delta_w=\frac{L\dot\psi}{v-b\dot\psi}=\frac{L}{R-b}
$$

In a left turn ($R>0$), the inner wheel is the left one with $b=+W/2$, and the outer wheel has $b=-W/2$:

$$
\tan\delta_{in}=\frac{L}{R-W/2},\qquad
\tan\delta_{out}=\frac{L}{R+W/2}
$$

::: tip Example
At $\delta=30°$, $R=0.520$ m. The inner wheel needs $\arctan\frac{0.3}{0.42}=35.6°$ and the outer wheel $\arctan\frac{0.3}{0.62}=25.8°$. That is a difference of almost 10°.
:::

The radius can be removed to get a condition on the wheel angles alone. Turn both fractions upside down, writing $\cot\delta=1/\tan\delta$, and subtract them:

$$
\cot\delta_{out}-\cot\delta_{in}=\frac{(R+W/2)-(R-W/2)}{L}
\quad\Longrightarrow\quad
\boxed{\ \cot\delta_{out}-\cot\delta_{in}=\frac WL\ }
$$

This is the **Ackermann condition**. If it holds, all four wheels roll without sliding. A real steering linkage satisfies it only approximately.

Adding the two fractions instead gives the bicycle angle that belongs to a pair of wheel angles:

$$
\cot\delta=\tfrac12(\cot\delta_{in}+\cot\delta_{out})
$$

It is the mean of the cotangents, not of the angles.

## A car can still reach every pose

The rear wheels cannot move sideways. In world coordinates, $w=0$ reads

$$
-\dot x\sin\psi+\dot y\cos\psi=0
$$

Does this mean that some positions are out of reach? Everyone who has parked a car knows the answer. You cannot move sideways directly, but you can get there with a few moves:

1. Drive forward with full left steering until the heading has changed by $\theta$.
2. Drive forward with full right steering until the heading is back at its original value.
3. Drive straight back.

<ParkingDemo />

The size of the shift follows from the circle. An arc of radius $R$ and angle $\theta$ that starts straight ahead ends $R\sin\theta$ further forward and $R(1-\cos\theta)$ to the side. The second arc is the same curve turned by half a revolution, so it adds the same amounts. After the two arcs the car is $2R\sin\theta$ ahead, which step 3 takes back. What remains is

$$
\Delta y=2R\,(1-\cos\theta)
$$

exactly sideways, with the original heading. The angle $\theta$ can be as small as you like, so this works in any gap that leaves a little room, if you repeat it often enough.

A constraint like this one limits the *velocity* at every moment, but not the *poses* that can be reached. Such constraints are called **nonholonomic**.

::: details For the curious: the same result with Lie brackets
Control theory has a general test for this. Driving forward at the curvatures $\pm\kappa_m$ moves the pose $\mathbf q=(x,y,\psi)$ along the directions

$$
X_\pm=(\cos\psi,\ \sin\psi,\ \pm\kappa_m)^\top
$$

Their combinations contain "straight ahead", $\mathbf g_1=(\cos\psi,\sin\psi,0)^\top$, and "turn", $\mathbf g_2=(0,0,1)^\top$. The first depends on the heading, which the second changes, and therefore the order in which you follow them matters. Follow $\mathbf g_1$, then $\mathbf g_2$, then $\mathbf g_1$ backward, then $\mathbf g_2$ backward, each for a short time $\varepsilon$. You do not return to the start. A second-order Taylor expansion shows that you end up displaced by $\varepsilon^2[\mathbf g_1,\mathbf g_2]$, where

$$
[\mathbf g_1,\mathbf g_2]
=\frac{\partial\mathbf g_2}{\partial\mathbf q}\mathbf g_1-\frac{\partial\mathbf g_1}{\partial\mathbf q}\mathbf g_2
=(\sin\psi,\ -\cos\psi,\ 0)^\top
$$

is called the **Lie bracket**. This is pure sideways motion. Since $\mathbf g_1$, $\mathbf g_2$ and their bracket are linearly independent, they span all three directions, and a car that can also reverse can reach every nearby pose.
:::

## Using the center of gravity as reference

The [dynamic model](./dynamics) works with the center of gravity (CG), because Newton's law is simplest there. The CG is $l_r$ ahead of the rear axle, so $a=l_r$ and $b=0$. From (1), its velocity has the forward part $v$ and the sideways part $l_r\dot\psi$.

It therefore does not move exactly in the direction in which the car points. The angle between the two is the **sideslip angle** $\beta$:

$$
\tan\beta=\frac{l_r\dot\psi}{v}=\frac{l_r}{L}\tan\delta
$$

By Pythagoras, or directly from the angle, the CG is also a little faster than the rear axle: $v_c=v/\cos\beta$. To write the model with $v_c$ and $\beta$, insert $v=v_c\cos\beta$ and $\tan\delta=(L/l_r)\tan\beta$ into the last equation of (3):

$$
\dot\psi=\frac{v_c\cos\beta}{L}\cdot\frac{L}{l_r}\tan\beta=\frac{v_c}{l_r}\sin\beta
$$

The model for the CG is

$$
\boxed{\ \dot x=v_c\cos(\psi+\beta),\quad
\dot y=v_c\sin(\psi+\beta),\quad
\dot\psi=\frac{v_c}{l_r}\sin\beta,\quad
\beta=\arctan\!\Big(\frac{l_r}{L}\tan\delta\Big)\ }
$$

where $(x,y)$ is now the position of the CG.

::: tip Example
With the CG in the middle, $l_r=0.15$ m, and at $\delta=20°$, $\beta=10.3°$ and $v_c$ is 1.6% larger than $v$. Mixing up $v$ and $v_c$ causes errors that are small but never go away.
:::

## Converting from $(v,\omega)$ commands

Much robot software sends a speed $v$ and a yaw rate $\omega$ (the turning speed $\dot\psi$) instead of a steering angle. Solving $\omega=\frac vL\tan\delta$ for the angle gives

$$
\delta=\arctan\frac{L\omega}{v},\qquad v\neq0
$$

The steering angle is limited to $\delta_{max}$, so the car can only turn as fast as its speed allows:

$$
|\omega|\le\frac{|v|\tan\delta_{max}}{L}=\frac{|v|}{R_{min}}
$$

<ReachableFigure />

At $v=0$, only $\omega=0$ is possible: a car cannot turn on the spot.

::: tip Example
A planner asks for $v=0.5$ m/s and $\omega=2$ rad/s. That needs $\delta=\arctan1.2=50°$, but the car stops at 30° and only reaches $\omega=0.96$ rad/s, so its turn is twice as wide as planned. Driving slower or faster does not bring it back to the planned path. The requested curvature $\omega/v=4$ 1/m is simply more than the car's maximum of $1/R_{min}=1.92$ 1/m.
:::

## Discretization

A simulator or a state estimator advances the pose in steps of $\Delta t$. During one step, $v$ and $\delta$ are constant. This section looks for the pose at the end of the step.

### Exact solution over one step

With constant $v$ and $\delta$, the yaw rate $\omega=v\tan\delta/L$ is constant too, so the heading grows steadily: $\psi(t)=\psi_k+\omega t$. Over the whole step it changes by $\Delta\psi=\omega\Delta t$. For the position, integrate the velocity:

$$
\begin{aligned}
x_{k+1}&=x_k+\int_0^{\Delta t}v\cos(\psi_k+\omega t)\,dt
=x_k+\frac v\omega\big[\sin(\psi_k+\Delta\psi)-\sin\psi_k\big]\\
y_{k+1}&=y_k+\int_0^{\Delta t}v\sin(\psi_k+\omega t)\,dt
=y_k-\frac v\omega\big[\cos(\psi_k+\Delta\psi)-\cos\psi_k\big]
\end{aligned}
$$

This is exact, but on a straight road $\omega=0$ and the formula divides by zero. To repair it, use the identity

$$
\sin(\psi+\Delta\psi)-\sin\psi=2\sin\frac{\Delta\psi}2\cos\Big(\psi+\frac{\Delta\psi}2\Big)
$$

and the matching one for the cosine. With $\frac v\omega=\frac{v\Delta t}{\Delta\psi}$, this gives

$$
\begin{aligned}
x_{k+1}&=x_k+v\Delta t\;\frac{\sin(\Delta\psi/2)}{\Delta\psi/2}\,\cos\!\Big(\psi_k+\frac{\Delta\psi}2\Big)\\
y_{k+1}&=y_k+v\Delta t\;\frac{\sin(\Delta\psi/2)}{\Delta\psi/2}\,\sin\!\Big(\psi_k+\frac{\Delta\psi}2\Big)
\end{aligned}
\tag{4}
$$

The fraction approaches 1 when $\Delta\psi$ approaches 0, so a program only has to treat that one case separately. The formula also has a clear geometric meaning:

<ChordFigure />

- The car follows an arc of length $v\Delta t$, but the straight distance between its ends, the chord, is a little shorter. The fraction is the ratio of the two.
- The chord points along the *average* heading $\psi_k+\Delta\psi/2$.

### Two approximations

Most programs use something simpler:

| Method | Change to (4) | Position error per step |
| --- | --- | --- |
| Midpoint | Uses the arc length instead of the chord length | $\approx v\Delta t\,\Delta\psi^2/24$, along the chord |
| Forward Euler | Also uses the first heading $\psi_k$ instead of the average one | $\approx v\Delta t\,\lvert\Delta\psi\rvert/2$, sideways |

The first error comes from the series $\frac{\sin z}{z}=1-\frac{z^2}{6}+\cdots$ with $z=\Delta\psi/2$. The second comes from a direction that is wrong by $\Delta\psi/2$. For a small $\Delta\psi$, the difference is large: a quantity like $0.1^2/24$ is more than a hundred times smaller than $0.1/2$.

::: tip Example
At $v=1$ m/s, $\delta=20°$ and $\Delta t=0.1$ s, the heading changes by $\Delta\psi=0.12$ rad per step. The error per step is 6 mm for forward Euler and 0.06 mm for the midpoint rule, and the midpoint rule costs almost nothing extra.
:::

<IntegrationDemo />

In a steady turn, every step of forward Euler is off by the same angle $\Delta\psi/2$, always toward the outside. The whole computed path is therefore the midpoint path turned by $\Delta\psi/2$ around the start. The simulator in these notes uses the midpoint rule.

## Where the model breaks down

A car on a curve is constantly accelerating toward the inside. Differentiate the velocity $\dot P=v\,\mathbf e_x$ with the product rule and use $\dot{\mathbf e}_x=\dot\psi\,\mathbf e_y$:

$$
\ddot P=\dot v\,\mathbf e_x+v\dot\psi\,\mathbf e_y
\quad\Longrightarrow\quad
a_y=v\dot\psi=v^2\kappa
$$

The first part is the change of speed. The second, $a_y$, points to the side and grows with the *square* of the speed.

Something must produce the force $ma_y$, and only the tires touch the road. But a tire produces a sideways force only when it slips a little sideways, which is what assumption 2 rules out. The model is therefore a good approximation as long as $a_y$ is small.

::: tip Example
On a circle of 1 m radius, $a_y=1$ m/s² at 1 m/s, which is about a tenth of what the tires can deliver. At 3 m/s it is 9 m/s², close to the grip limit.
:::

The [dynamics page](./dynamics#understeer-and-oversteer) shows how the needed steering angle changes with $a_y$, and what happens at high speed.

# Lanes and Speed

<script setup>
import FrenetDemo from '../.vitepress/demos/FrenetDemo.vue'
import QuinticDemo from '../.vitepress/demos/QuinticDemo.vue'
import SamplingDemo from '../.vitepress/demos/SamplingDemo.vue'
import ProfileDemo from '../.vitepress/demos/ProfileDemo.vue'
</script>

On a road or a track, the car does not have to search for a way. A line that shows the way is already there, such as the middle of the lane. Two decisions remain:

- **Where next to the line?** The car may have to move to the side to avoid an obstacle.
- **How fast?** It should be as fast as possible, without sliding out of the corners.

## Coordinates along the road

In the coordinates $x$ and $y$, even "stay in the lane" is complicated when the road is curved. It is much easier to describe the car as a passenger would: "20 m down the road, and 1 m left of the middle."

These are the **Frenet coordinates**. $s$ is the distance along the reference line, and $d$ is the offset to its left. In these coordinates, every road is straight.

<FrenetDemo />

### Kinematics in Frenet coordinates

How do $s$ and $d$ change when the car drives with the speed $v$?

At the point $\mathbf r(s)$ of the line, let $\mathbf t$ be the unit vector along the line and $\mathbf n$ the one to its left. The curvature of the line there is $\kappa_r$. Take the center of the rear axle as the position of the car:

$$
\mathbf p=\mathbf r(s)+d\,\mathbf n(s)
$$

Take the derivative with respect to time. We need to know how $\mathbf r$ and $\mathbf n$ change along the line:

- Moving along the line changes $\mathbf r$ in the direction of $\mathbf t$, so $d\mathbf r/ds=\mathbf t$.
- The line turns to the left by $\kappa_r$ per meter, and $\mathbf n$ turns with it. When a unit vector turns to the left, its tip moves to its own left. The left of $\mathbf n$ is $-\mathbf t$, so $d\mathbf n/ds=-\kappa_r\mathbf t$.

With the chain and product rules,

$$
\dot{\mathbf p}=\dot s\,\mathbf t+\dot d\,\mathbf n-d\,\kappa_r\dot s\,\mathbf t
=\dot s\,(1-\kappa_rd)\,\mathbf t+\dot d\,\mathbf n
$$

The rear axle cannot slide sideways, so it moves with the speed $v$ in the direction of the heading. Let $\Delta\psi=\psi-\psi_r$ be its angle to the line. Then

$$
\dot{\mathbf p}=v\cos\Delta\psi\,\mathbf t+v\sin\Delta\psi\,\mathbf n
$$

Compare the two. The heading $\psi$ changes by $v\tan\delta/L$, as in the [bicycle model](../modeling/kinematics), and the direction of the line changes by $\kappa_r\dot s$. Together,

$$
\boxed{\ \dot s=\frac{v\cos\Delta\psi}{1-\kappa_rd},\qquad
\dot d=v\sin\Delta\psi,\qquad
\Delta\dot\psi=\frac{v\tan\delta}{L}-\kappa_r\dot s\ }
$$

The factor $1-\kappa_rd$ is the effect of the inner lane. In a left turn with the radius $R_r=1/\kappa_r$, a car at the offset $d$ drives a circle with the smaller radius $R_r-d$. The ratio of the two is $(R_r-d)/R_r=1-\kappa_rd$. So the car on the inside covers more of the road with the same speed. Runners start at different places on the curved lanes for the same reason.

::: tip Example
The line turns left with a radius of 1 m, and the car is 0.35 m to the left of it. Then $1-\kappa_rd=0.65$. At 1 m/s parallel to the line, $s$ grows by $1/0.65=1.54$ m per second.
:::

At $d=R_r$, the factor is zero. The car is then at the center of the turn, where all the crosswise lines of the grid meet, and $s$ has no clear value. Use these coordinates only closer to the line than that.

## Changing the lane smoothly {#smooth-lateral-motion-quintic-polynomials}

The car should move to the side by $0.4$ m within one second. Which curve $d(t)$ should it take?

A straight ramp has a corner at both ends. There the speed to the side jumps, which would need an infinite acceleration. A better curve starts and ends with zero speed and zero acceleration to the side. That makes six conditions, three at each end: position, speed and acceleration. A polynomial of degree five has six coefficients, just enough to meet them:

$$
d(t)=c_0+c_1t+c_2t^2+c_3t^3+c_4t^4+c_5t^5
$$

It is called a **quintic polynomial**. The first three coefficients follow at $t=0$, where all higher terms vanish:

$$
c_0=d_0,\qquad c_1=\dot d_0,\qquad c_2=\tfrac12\ddot d_0
$$

The conditions at the end time $T$ are three linear equations for the rest:

$$
\begin{bmatrix}T^3&T^4&T^5\\3T^2&4T^3&5T^4\\6T&12T^2&20T^3\end{bmatrix}
\begin{bmatrix}c_3\\c_4\\c_5\end{bmatrix}=
\begin{bmatrix}d_T-c_0-c_1T-c_2T^2\\\dot d_T-c_1-2c_2T\\\ddot d_T-2c_2\end{bmatrix}
$$

The determinant is $2T^9$, so there is exactly one solution for every $T>0$.

<QuinticDemo />

For a change by $D$ that starts and ends at rest, the solution is

$$
d(t)=D\,(10u^3-15u^4+6u^5),\qquad u=\frac tT
$$

Its largest speed is $1.88\,D/T$, in the middle. The largest acceleration is $5.77\,D/T^2$. Half the time needs four times the acceleration, so the grip of the tires sets the shortest possible time. This is the value on a straight road. In a curve, the acceleration $v^2\kappa$ of the curve is added.

::: tip Example
For $D=0.4$ m in $T=1$ s, the car needs $5.77\cdot0.4=2.3$ m/s² to the side. If $4$ m/s² are allowed, the shortest time is $T=\sqrt{5.77\cdot0.4/4}=0.76$ s. At 3 m/s, this is 2.3 m of road.
:::

### Why degree five is the best choice {#why-degree-five}

We chose the polynomial because the number of conditions fits. But it is also the smoothest curve of all. The derivative of the acceleration is called **jerk**. Passengers feel it as a jolt, and a servo has to follow it. Among all curves that meet the six conditions, the quintic has the smallest total

$$
J=\int_0^T\dddot d^{\,2}\,dt
$$

::: details Proof
Let $d(t)$ be the best curve. Change it a little to $d+\varepsilon\eta$, where $\eta(t)$ is any smooth function. The new curve must meet the same conditions, so $\eta$, $\dot\eta$ and $\ddot\eta$ are zero at both ends. Because $d$ is the best, the derivative of $J$ with respect to $\varepsilon$ must be zero at $\varepsilon=0$:

$$
2\int_0^T\dddot d\;\dddot\eta\;dt=0
$$

Integrate by parts three times. Each time, one derivative moves from $\eta$ to $d$ and the sign changes. The terms at the ends vanish, because $\eta$, $\dot\eta$ and $\ddot\eta$ are zero there:

$$
-2\int_0^T\frac{d^6d}{dt^6}\;\eta\;dt=0
$$

This must hold for every $\eta$, which is only possible if the sixth derivative of $d$ is zero everywhere. Integrate six times, and $d$ is a polynomial of degree five. It is indeed a minimum, because $J$ grows by $\varepsilon^2\int\dddot\eta^{\,2}dt\ge0$ for any change.
:::

## Choosing among many curves

Which offset should the car choose, and how long should the change take? A **sampling planner** simply tries many combinations:

1. **Generate** a quintic for each combination of a new offset and a length.
2. **Discard** the curves that hit an obstacle, leave the road or turn more sharply than the car can.
3. **Choose** the one with the lowest cost.

The cost puts a number on what we want. Here it has two parts, the jerk and the offset from the middle, with a weight $w$:

$$
\text{cost}=0.1\int(d''')^2\,ds+w\int d^2\,ds
$$

The curves are now functions of the distance $s$ instead of time, so the primes are derivatives with respect to $s$. The mathematics is the same, and the shape of the path no longer depends on the speed.

<SamplingDemo />

Move the obstacle across the road. The chosen path switches from one side to the other at some point. This is a strength of the method. An optimization that improves a single path step by step would stay on the side where it started.

The planner repeats this many times per second, and each time it starts from the present offset, speed and acceleration of the plan. So the car can react when an obstacle moves. If all curves are discarded, the car has to brake.

## Speed planning

The path is now fixed. How fast may the car drive at each point? The limits are the grip in corners, the motor and the brakes.

### The limit from the corners {#corner-limit}

On a path with the curvature $\kappa$, the acceleration to the side is $a_y=v^2\kappa$. The tires allow at most $a_{y,max}$. Solve for the speed:

$$
v_{lim}=\min\left(v_{max},\ \sqrt{\frac{a_{y,max}}{|\kappa|}}\right)
$$

A turn with a radius of 1 m and $a_{y,max}=6$ m/s² gives $v_{lim}=2.45$ m/s.

This limit jumps between corners and straights, and the car cannot follow jumps. It has to brake before the corner, and it needs some distance to get fast again after it.

### Two passes over the path {#two-passes}

How much can the speed change over a short distance? Multiply the acceleration by $ds/ds$ to replace time with distance:

$$
a=\frac{dv}{dt}=\frac{dv}{ds}\,\frac{ds}{dt}=v\,\frac{dv}{ds}=\frac12\frac{d(v^2)}{ds}
$$

So with constant acceleration, $v^2$ grows linearly with distance. Between two points that are $\Delta s$ apart,

$$
v_{i+1}^2=v_i^2+2a\,\Delta s
$$

::: tip Example
The car arrives at 5 m/s, and the corner allows 2.45 m/s. With a braking limit of 5 m/s², it has to start braking $(5^2-2.45^2)/(2\cdot5)=1.9$ m before the corner.
:::

Start with $v_i=v_{lim}$ at all points. Then set the first point to the present speed of the car, which is zero if it stands. If the car has to stop at the end, set the last point to zero. Now go through the path twice.

**Forward.** From the start to the end, no point may be faster than the motor can reach from the point before it:

$$
v_{i+1}\leftarrow\min\Big(v_{i+1},\ \sqrt{v_i^2+2a_{acc}\Delta s}\Big)
$$

**Backward.** From the end to the start, no point may be faster than the brakes can slow down before the next point:

$$
v_i\leftarrow\min\Big(v_i,\ \sqrt{v_{i+1}^2+2a_{dec}\Delta s}\Big)
$$

The braking must be computed backward, because the car has to know the corner before it gets there.

<ProfileDemo />

Each pass lowers a speed only where a limit requires it. No speed could be any higher, so this is the fastest profile that keeps all the limits. The driving time is the sum over all pieces, each with its average speed:

$$
T=\sum_i\frac{2\Delta s}{v_i+v_{i+1}}
$$

What makes the car faster? With the values at the start of the demo, the track takes 5.22 s. Doubling the grip in corners saves 0.96 s, and doubling the acceleration saves 0.49 s. Twice the braking saves only 0.05 s, because this track has little braking.

### Sharing the grip {#combined-grip}

A tire cannot give its full force to the side and forward at the same time. The [total force is limited](../modeling/dynamics#measured-tires-and-combined-forces), whatever its direction. So a car that uses all its grip to corner has nothing left to speed up or brake.

A simple rule is an ellipse. The two accelerations, each divided by its own limit, must stay inside a unit circle:

$$
\Big(\frac{a_x}{a_{x,max}}\Big)^2+\Big(\frac{a_y}{a_{y,max}}\Big)^2\le1
\quad\Longrightarrow\quad
a_x\le a_{x,max}\sqrt{1-\Big(\frac{v^2\kappa}{a_{y,max}}\Big)^2}
$$

In the two passes, replace the constant $a_{acc}$ and $a_{dec}$ with this value. Turn on "Share the grip" in the demo and look at the exits of the corners. The car can only speed up as the path becomes straighter.

The finished profile goes to the [speed controller](../control/speed) as its target, and the path goes to the [steering controller](../control/tracking).

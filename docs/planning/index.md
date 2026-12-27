# Shortest Paths

<script setup>
import DubinsDemo from '../.vitepress/demos/DubinsDemo.vue'
import TangentFigure from '../.vitepress/demos/TangentFigure.vue'
import MiddleCircleFigure from '../.vitepress/demos/MiddleCircleFigure.vue'
import ClothoidDemo from '../.vitepress/demos/ClothoidDemo.vue'
</script>

The controllers of the last chapter follow a path. Where does the path come from? That is the task of the **planner**. It is split into three questions, with one page each:

1. What is the shortest path that a car can drive from one pose to another? This page answers it for an empty floor.
2. How does the car find a way [around obstacles](./search)?
3. On a road or track, which line does the car take, and [how fast](./trajectory)?

<span id="search-with-obstacles-hybrid-a"></span><span id="collision-checking"></span><span id="covering-the-car-with-circles"></span><span id="space-needed-in-a-turn"></span><span id="planning-along-a-reference-line-frenet-frame"></span><span id="kinematics-in-frenet-coordinates"></span><span id="smooth-lateral-motion-quintic-polynomials"></span><span id="speed-planning"></span>

A **pose** is a position together with a heading, $(x,y,\psi)$. For a car, both matter. You cannot park by reaching the right spot in the wrong direction.

## What a car can drive

For a point that moves freely, the shortest path is a straight line. A car has two restrictions:

- The path must be **tangent to the heading**. The rear axle [cannot move sideways](../modeling/kinematics#the-no-slip-constraint).
- The **curvature is limited**. At full steering, the car drives a circle with the [smallest radius](../modeling/kinematics#turning-radius-and-curvature)

$$
R_{min}=\frac{L}{\tan\delta_{max}},\qquad |\kappa|\le\frac1{R_{min}}
$$

On this page the smallest radius is called $\rho$. For the example car with $L=0.3$ m and $\delta_{max}=30°$, it is $\rho=0.52$ m.

## Shortest paths: Dubins

First let the car drive forward only. Lester Dubins solved this case in 1957. Try it before you read on: drag the two cars, and see which path is the shortest.

<DubinsDemo />

Two things stand out:

- Every path consists of circles with the smallest radius and straight lines. There is nothing in between.
- There are at most three pieces.

So a path can be described by three letters: $L$ for a left arc, $S$ for straight and $R$ for a right arc. $LSL$ means left, straight, left.

### Why only arcs and straight lines appear

Think of the path as a string that you pull tight. The string also resists bending: its radius can never be smaller than $\rho$.

Look at any small piece of the string. If it is curved, but less than the limit allows, then you can still pull it a little straighter, and the path becomes shorter. So it was not the shortest one. Pulling stops only when each piece is either

- already straight, or
- bent to the limit.

This explains the shape, but it is not a proof. The proof uses a tool from optimal control.

::: details Proof with Pontryagin's principle
At unit speed, the length of a path equals its driving time. The problem is

$$
\min T\quad\text{with}\quad \dot x=\cos\psi,\quad \dot y=\sin\psi,\quad \dot\psi=u,\quad |u|\le1/\rho
$$

where the input $u$ is the curvature. Pontryagin's maximum principle adds one multiplier $\lambda_i(t)$ for each state, similar to a Lagrange multiplier. It says how much a small change of this state at time $t$ would help with the rest of the path. The multipliers are never all zero at the same time. They form the **Hamiltonian**, the sum of each multiplier times the derivative of its state:

$$
H=\lambda_1\cos\psi+\lambda_2\sin\psi+\lambda_3u
$$

The principle states two things about an optimal path. At every moment, the input makes $H$ as large as possible. And the multipliers change by $\dot\lambda_i=-\partial H/\partial q_i$, where $q_i$ is the state $i$.

**The multipliers.** $H$ does not contain $x$ or $y$, so $\lambda_1$ and $\lambda_2$ are constant. For the heading,

$$
\dot\lambda_3=\lambda_1\sin\psi-\lambda_2\cos\psi=\lambda_1\dot y-\lambda_2\dot x
$$

The right side can be integrated directly:

$$
\lambda_3=\lambda_1y-\lambda_2x+c
\tag{1}
$$

**The input.** Only the last term of $H$ contains $u$, and it is linear in $u$. There are two cases:

- $\lambda_3\ne0$. The largest value of $\lambda_3u$ is at a limit, $u=\pm1/\rho$ with the sign of $\lambda_3$. The car drives an arc at full steering.
- $\lambda_3=0$ during a whole interval. Then $\lambda_1$ and $\lambda_2$ cannot both be zero, because the multipliers are never all zero. By (1), the car then stays on the line $\lambda_1y-\lambda_2x+c=0$. It drives straight, with $u=0$.

So only arcs of radius $\rho$ and straight lines are left. Equation (1) says even more: the car drives straight, or changes from one side to the other, only where $\lambda_3=0$. All these places lie on one common line. A straight piece runs along this line. An arc next to it touches the line, and comes back to it only after a full circle, which is never the shortest way. So there is at most one arc before a straight piece and one after it. With arguments of this kind, Dubins showed that three pieces are always enough.
:::

A piece may have the length zero, so paths with fewer pieces are included. Six types of paths remain:

$$
LSL,\quad RSR,\quad LSR,\quad RSL,\quad LRL,\quad RLR
$$

The rest is simple. Compute all six, and keep the shortest.

### Computing the candidates

At the start, the car can turn left or right at full steering. Each choice gives a circle that touches the heading. The same holds at the goal. A path of the type arc, straight, arc follows the start circle, leaves it on a tangent, and joins the goal circle.

<TangentFigure />

**The centers.** Let $\mathbf t(\theta)=(\cos\theta,\sin\theta)$ be the unit vector in the direction $\theta$, and $\mathbf n(\theta)=(-\sin\theta,\cos\theta)$ the one to its left. For a car at $\mathbf p$ with heading $\psi$, the center of the left circle is $\rho$ to the left, and that of the right circle is $\rho$ to the right:

$$
\mathbf c=\mathbf p\pm\rho\,\mathbf n(\psi)
$$

Let $d$ be the distance from the start center $\mathbf c_0$ to the goal center $\mathbf c_1$, and $\varphi$ the direction of this line. We need the length $\ell$ of the straight piece and its heading $\theta$.

**LSL.** Both circles are on the left of the straight line, at the same distance $\rho$. So the line between the centers is parallel to the straight piece and has the same length:

$$
\ell=d,\qquad\theta=\varphi
$$

**LSR.** Now the straight line passes between the circles. Shift it sideways until it goes through $\mathbf c_0$. Together with the line between the centers, it forms a triangle with a right angle. One side is $2\rho$, one radius from each circle, and the other is $\ell$. Pythagoras and the definition of the tangent give

$$
\ell=\sqrt{d^2-4\rho^2},\qquad \theta=\varphi+\arctan\frac{2\rho}{\ell}
$$

If $d<2\rho$, the circles overlap and there is no such tangent. This candidate then does not exist.

**The arcs.** On the first arc, the heading grows from $\psi_0$ to $\theta$. A left turn can only increase the heading, so the angle is taken between $0$ and $2\pi$:

$$
\text{length of LSL}=\rho\,\big[(\theta-\psi_0)\bmod2\pi\big]+\ell+\rho\,\big[(\psi_1-\theta)\bmod2\pi\big]
$$

In LSR, the last arc turns right, so its angle is $(\theta-\psi_1)\bmod2\pi$. RSR and RSL are mirror images. Swap left and right, and the same formulas apply.

::: tip Example
The car starts at the origin with heading $0$. The goal is at $(2,1)$ m with heading $90°$, as in the demo at the beginning.

LSL: the centers are $\mathbf c_0=(0,\,0.52)$ and $\mathbf c_1=(2-0.52,\,1)=(1.48,\,1)$. The vector between them is $(1.48,\,0.48)$. So $\ell=1.56$ m and $\theta=18°$. The arcs are $18°$ and $90°-18°=72°$, together a quarter of a circle or $0.82$ m. The path is $2.37$ m long.

LSR: the goal circle is now on the right, at $\mathbf c_1=(2.52,\,1)$. This gives $\ell=2.35$ m and $\theta=35°$. The last arc must turn right from $35°$ to $90°$, which takes $305°$. The path is $5.43$ m long.
:::

::: details The types LRL and RLR
When the start and the goal are close together, there may be no room for a straight piece. The car then uses three circles. In LRL, the middle circle turns right and touches both others.

<MiddleCircleFigure />

Two circles of radius $\rho$ touch when their centers are $2\rho$ apart. So the center $\mathbf c_m$ of the middle circle is $2\rho$ away from both $\mathbf c_0$ and $\mathbf c_1$. The three centers form a triangle with two equal sides. Half of it is a right triangle with the side $d/2$ and the hypotenuse $2\rho$, so

$$
\cos\gamma=\frac{d/2}{2\rho}=\frac{d}{4\rho}
$$

This type exists only if $d\le4\rho$. The middle circle can lie on either side of the line, in the direction $\varphi\pm\gamma$ from $\mathbf c_0$. Compute both and keep the shorter one.

The car changes circles at the point halfway between two centers. On a left circle, the heading is $90°$ more than the direction from the center to the car. So the first arc ends at the heading $\varphi\pm\gamma+90°$. The second change follows in the same way from the direction from $\mathbf c_1$ to $\mathbf c_m$.

Example: turn around on the spot, from heading $0$ to $180°$ at the same position. The shortest forward path is LRL with the angles $60°$, $300°$ and $60°$. The sum is $420°$, or $3.81$ m.
:::

### Reeds–Shepp

A real car can also reverse. This helps most when the goal is close. In the demo, the goal is 60 cm to the left of the car, as in a parking maneuver.

<DubinsDemo reverse />

The path is now called a **Reeds–Shepp path**, after the authors who solved this case in 1990. A plus sign means forward and a minus sign means reverse. The pulled string still explains the pieces, so there are again only full-steering arcs and straight lines. New are the **cusps**, the points where the car stops and changes direction.

| Goal | Forward only | With reversing |
| --- | --- | --- |
| 60 cm to the left, same heading | 3.87 m | 1.46 m |
| Same place, opposite heading | 3.81 m | 1.63 m |

The second row is the three-point turn that you know from driving on a narrow road. It has three arcs of $60°$, forward, reverse and forward. Each arc turns the car further in the same direction, because reversing with the wheels to the right turns the car to the left. Together they are $180°$, and $\pi\rho=1.63$ m.

There are more combinations than before, with up to five pieces and two cusps. Reeds and Shepp gave a list of 48 types with a formula for each. As before, a program computes all of them and keeps the shortest.

::: details What changes in the proof
The direction of driving is a second input $v\in\{+1,-1\}$. Let $u$ now be the turning rate, $\dot\psi=u$. The curvature is $u/v$, so in reverse the wheels point to the other side for the same $u$. The Hamiltonian becomes

$$
H=v\,(\lambda_1\cos\psi+\lambda_2\sin\psi)+\lambda_3u
$$

The term with $u$ is the same as before, so the pieces are still full-steering arcs and straight lines. The direction $v$ takes the sign of $\lambda_1\cos\psi+\lambda_2\sin\psi$. When this expression changes its sign, the car changes its direction.

In the three-point turn, the expression is zero all the time, and the principle does not decide the direction. There only the total angle counts. The heading must change by $180°$, and at full steering this takes at least $\pi\rho$, however it is split into forward and reverse.
:::

## Making the path drivable

There is a problem with these paths. At the point where a straight line meets an arc, the curvature jumps from $0$ to $1/\rho$. To follow this, the front wheels would have to turn from $0$ to $30°$ instantly. A servo needs time for it, and the car keeps moving.

**How fast can the curvature change?** Use $\kappa=\tan\delta/L$. The chain rule and $\dot\delta$ give the change per second. The car covers $v$ meters per second, so divide by $v$ to get the change per meter:

$$
\frac{d\kappa}{ds}=\frac1v\cdot\frac{\dot\delta}{L\cos^2\delta}
$$

Since $\cos^2\delta\le1$, a servo with the speed $\dot\delta_{max}$ can always reach the rate

$$
\sigma=\frac{\dot\delta_{max}}{vL}
$$

**Clothoids.** So insert a piece between the line and the arc where the curvature grows at this constant rate. Such a curve is called a **clothoid**. You drive almost exactly one when you turn the steering wheel evenly at constant speed. Highway exits are built like this.

$$
\kappa(s)=\kappa_0+\sigma s
$$

Integrate once to get the heading, and once more to get the position:

$$
\psi(s)=\psi_0+\kappa_0s+\tfrac12\sigma s^2
$$

$$
x(s)=x_0+\int_0^s\cos\psi\,d\eta,\qquad y(s)=y_0+\int_0^s\sin\psi\,d\eta
$$

The last two integrals have no simple formula. They are computed numerically, in small steps.

To go from a straight line to the smallest radius, the curvature must grow by $1/\rho$. This takes the distance

$$
\ell_c=\frac{1/\rho}{\sigma}=\frac{vL}{\rho\,\dot\delta_{max}}
$$

::: tip Example
A servo that turns with $5$ rad/s ($286°$/s) needs about $0.1$ s to go from the middle to $30°$. At $2$ m/s, $\ell_c=2\cdot0.3/(0.52\cdot5)=0.23$ m. At half the speed, half the distance is enough.
:::

The demo shows what happens without a clothoid. The car starts to steer at the beginning of the arc, which is too late, and leaves the corner next to the planned line.

<ClothoidDemo />

::: tip Leave something for the controller
A path that uses the full steering angle leaves no steering to correct errors. If the car drifts to the outside of such an arc, the controller cannot bring it back. Plan with a radius that is somewhat larger than the smallest one, for example by 10 to 20%.
:::

## Overview

| Method | What it does | Typical use |
| --- | --- | --- |
| Dubins | Shortest forward path without obstacles | Connecting two poses |
| Reeds–Shepp | Shortest path with reversing, without obstacles | Parking, estimate for Hybrid A\* |
| [Hybrid A\*](./search#hybrid-a) | Searches over poses that the car can reach | Open areas with obstacles |
| [Sampling along a line](./trajectory#choosing-among-many-curves) | Makes many smooth curves and takes the cheapest | Roads and tracks |
| [Speed profile](./trajectory#speed-planning) | Fastest speeds along a given path | Roads and tracks |
| Optimization, such as TEB (timed elastic band) | Moves the poses of a first path, and the times between them, until the cost is lowest | Local planning around obstacles |

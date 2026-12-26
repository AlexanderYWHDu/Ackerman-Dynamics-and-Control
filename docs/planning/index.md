# Path Planning

An Ackermann car cannot follow an arbitrary path. Its curvature is bounded by $|\kappa|\le\kappa_{max}=1/R_{min}$, with [$R_{min}=L/\tan\delta_{max}$](../modeling/kinematics#turning-radius-and-curvature), and its heading must stay tangent to the path. The corners in a plain grid A\* path violate both conditions.

## Shortest paths: Dubins

**Problem.** Find the shortest forward-only path between two poses $(x,y,\psi)$ with $|\kappa|\le\kappa_{max}$. At unit speed, length equals time:

$$
\min T\quad\text{s.t.}\quad \dot x=\cos\psi,\ \ \dot y=\sin\psi,\ \ \dot\psi=u,\ \ |u|\le\kappa_{max}
$$

### Why only arcs and straight lines appear

Pontryagin's maximum principle introduces costates $\lambda_1,\lambda_2,\lambda_3$ and the Hamiltonian

$$
H=\lambda_1\cos\psi+\lambda_2\sin\psi+\lambda_3u
$$

An optimal input maximizes $H$ at every moment. The costates satisfy $\dot\lambda_i=-\partial H/\partial q_i$ with $\mathbf q=(x,y,\psi)$:

$$
\dot\lambda_1=0,\qquad \dot\lambda_2=0,\qquad
\dot\lambda_3=\lambda_1\sin\psi-\lambda_2\cos\psi=\lambda_1\dot y-\lambda_2\dot x
$$

So $\lambda_1,\lambda_2$ are constant, and $\lambda_3$ can be integrated directly:

$$
\lambda_3=\lambda_1y-\lambda_2x+c
\tag{1}
$$

$H$ is linear in $u$, which leaves two cases:

- **$\lambda_3\neq0$.** The maximum is at a limit, $u=\kappa_{max}\operatorname{sign}\lambda_3$. The car drives an arc at full steering.
- **$\lambda_3=0$ over an interval.** By (1), the car stays on the line $\lambda_1y-\lambda_2x+c=0$, so $u=0$. The car drives straight.

An optimal path therefore consists only of arcs of radius $R_{min}$ and straight segments. Equation (1) also shows that every straight segment and every change of turning direction lies on one common line. Using this property, Dubins proved that at most three segments are needed. With $L$ for a left arc, $R$ for a right arc and $S$ for a straight segment, the candidates are

$$
LSL,\quad RSR,\quad LSR,\quad RSL,\quad LRL,\quad RLR
$$

A planner computes all that exist and keeps the shortest.

### Computing the candidates

Let $\rho=R_{min}$, $\mathbf t(\theta)=(\cos\theta,\sin\theta)$ and $\mathbf n(\theta)=(-\sin\theta,\cos\theta)$. The center of a left arc through pose $(\mathbf p,\psi)$ is $\mathbf p+\rho\,\mathbf n(\psi)$, and that of a right arc is $\mathbf p-\rho\,\mathbf n(\psi)$. Let $\mathbf d=\mathbf c_1-\mathbf c_0$ be the vector from the start circle to the goal circle, with length $d$ and direction $\varphi$.

**LSL.** The car leaves the first circle at $\mathbf c_0-\rho\,\mathbf n(\theta)$ and joins the second at $\mathbf c_1-\rho\,\mathbf n(\theta)$, where $\theta$ is the heading on the straight. The offsets cancel, so $\mathbf d=\ell\,\mathbf t(\theta)$:

$$
\ell=d,\qquad\theta=\varphi
$$

$$
\text{length}=\rho\,[(\theta-\psi_0)\bmod2\pi]+\ell+\rho\,[(\psi_1-\theta)\bmod2\pi]
$$

**LSR.** The second circle is now on the other side, and the car joins it at $\mathbf c_1+\rho\,\mathbf n(\theta)$. Then

$$
\mathbf d=\ell\,\mathbf t(\theta)-2\rho\,\mathbf n(\theta)
$$

$\mathbf t$ and $\mathbf n$ are perpendicular, so taking the length and the direction gives

$$
\ell=\sqrt{d^2-4\rho^2},\qquad \theta=\varphi+\arctan\frac{2\rho}{\ell}
$$

This candidate exists only if $d\ge2\rho$. The final arc turns right, so its angle is $(\theta-\psi_1)\bmod2\pi$. RSR and RSL follow by mirror symmetry.

### Reeds–Shepp

Reeds–Shepp paths also allow reversing, with $v\in\{+1,-1\}$. The Hamiltonian becomes $H=v(\lambda_1\cos\psi+\lambda_2\sin\psi)+\lambda_3u$. The steering argument is unchanged, so the pieces are still full-steering arcs and straight lines. The direction $v$ switches when $\lambda_1\cos\psi+\lambda_2\sin\psi$ changes sign, which produces the cusps seen in parking maneuvers. The optimal path belongs to a finite list of 48 candidate types.

### Making the path drivable

Curvature jumps between segments, for example from $0$ to $\kappa_{max}$. The steering angle cannot jump. Differentiating $\kappa=\tan\delta/L$ gives the achievable rate of change over distance:

$$
\frac{d\kappa}{ds}=\frac{1}{v}\cdot\frac{\dot\delta}{L\cos^2\delta}
\quad\Longrightarrow\quad
\left|\frac{d\kappa}{ds}\right|\le\frac{\dot\delta_{max}}{vL}\ \text{ is always achievable}
$$

because $\cos^2\delta\le1$. A curve whose curvature changes linearly with distance is a *clothoid*:

$$
\kappa(s)=\kappa_0+\sigma s,\qquad
\psi(s)=\psi_0+\kappa_0s+\tfrac12\sigma s^2
$$

$$
x(s)=x_0+\int_0^s\cos\psi\,d\eta,\quad y(s)=y_0+\int_0^s\sin\psi\,d\eta
$$

Inserting clothoids with $|\sigma|\le\dot\delta_{max}/(vL)$ between arcs and lines gives a path the steering can follow. The position integrals have no elementary closed form and are evaluated numerically.

## Search with obstacles: Hybrid A\*

Hybrid A\* searches over $(x,y,\psi)$. Unlike grid A\*, each node stores the continuous pose that was actually reached, so the result is drivable.

**Expansion.** From each node, apply a few steering angles for a fixed arc length $s$ and use the [exact arc solution](../modeling/kinematics#exact-solution-over-one-step) to compute the next poses. Choose $s$ longer than a cell diagonal, so that each motion leaves its current cell.

**Cost.** Nodes are ordered by $f=g+h$, where $g$ is the cost so far and $h$ estimates the remaining cost. Penalties for reversing, changing direction and steering are added to $g$.

**Heuristic.** A\* needs $h\le h^*$, where $h^*$ is the true remaining cost. Two lower bounds are available:

- $h_1$: the Reeds–Shepp length, which ignores obstacles.
- $h_2$: the shortest path around obstacles for a point that can move in any direction, which ignores the turning radius.

Each solves a problem with *fewer* constraints. Removing constraints can only reduce the minimum, so $h_1\le h^*$ and $h_2\le h^*$. It follows that

$$
h=\max(h_1,h_2)\le h^*
$$

is also valid, and at least as informative as either. $h_1$ matters most near the goal, where the final heading is important, and $h_2$ matters most in mazes and dead ends.

::: info Optimality
Hybrid A\* keeps only one continuous pose per cell and discards the others. This makes the search finite but removes the optimality guarantee of A\*, even with a valid heuristic.
:::

## Planning along a reference line: Frenet frame

On a road or track, it is convenient to describe the car by its distance $s$ along a reference line and its lateral offset $d$ to the left.

### Kinematics in Frenet coordinates

Write the position as $\mathbf p=\mathbf r(s)+d\,\mathbf n(s)$, where $\mathbf t$ and $\mathbf n$ are the unit tangent and left normal and $\kappa_r$ is the curvature of the reference. Since $\mathbf r'=\mathbf t$ and $\mathbf n'=-\kappa_r\mathbf t$,

$$
\dot{\mathbf p}=\dot s\,(1-\kappa_rd)\,\mathbf t+\dot d\,\mathbf n
$$

The rear axle moves at speed $v$ at an angle $\Delta\psi=\psi-\psi_r$ to the tangent. Comparing components gives

$$
\boxed{\ \dot s=\frac{v\cos\Delta\psi}{1-\kappa_rd},\qquad
\dot d=v\sin\Delta\psi,\qquad
\Delta\dot\psi=\frac{v\tan\delta}{L}-\kappa_r\dot s\ }
$$

The first equation fails at $\kappa_rd=1$, the center of curvature of the reference. Frenet coordinates are only valid closer to the line than that.

### Smooth lateral motion: quintic polynomials

A comfortable lane change minimizes the squared jerk $\int_0^T\dddot d^{\,2}\,dt$. For a cost that depends only on the third derivative, the Euler–Lagrange equation is

$$
-\frac{d^3}{dt^3}\Big(\frac{\partial}{\partial\dddot d}\,\dddot d^{\,2}\Big)=-2\,\frac{d^6d}{dt^6}=0
$$

The solution is a polynomial of degree five, $d(t)=\sum_{i=0}^5c_it^i$. Its six coefficients match the position, velocity and acceleration at both ends. The start gives $c_0=d_0$, $c_1=\dot d_0$ and $c_2=\ddot d_0/2$. The end gives

$$
\begin{bmatrix}T^3&T^4&T^5\\3T^2&4T^3&5T^4\\6T&12T^2&20T^3\end{bmatrix}
\begin{bmatrix}c_3\\c_4\\c_5\end{bmatrix}=
\begin{bmatrix}d_T-c_0-c_1T-c_2T^2\\\dot d_T-c_1-2c_2T\\\ddot d_T-2c_2\end{bmatrix}
$$

The determinant is $2T^9$, so a unique solution exists for every $T>0$. A sampling planner generates many such curves with different $d_T$ and $T$, discards those that collide or exceed $\kappa_{max}$, and selects the cheapest.

## Speed planning

A path only says where to drive. The speed profile must respect grip, motor and braking limits.

**Cornering limit.** Lateral acceleration is $a_y=v^2\kappa$. Requiring $|a_y|\le a_{y,max}$ gives

$$
v(s)\le v_{lim}(s)=\min\left(v_{max},\ \sqrt{\frac{a_{y,max}}{|\kappa(s)|}}\right)
$$

**Acceleration limit.** Use the chain rule to replace time with distance:

$$
a=\frac{dv}{dt}=\frac{dv}{ds}v=\frac12\frac{d(v^2)}{ds}
$$

For constant acceleration, $v^2$ is linear in distance, so between points $\Delta s$ apart $v_{i+1}^2=v_i^2+2a\Delta s$. This gives two passes, starting from $v_i=v_{lim}(s_i)$ and the required end speeds:

$$
\begin{aligned}
\text{forward:}\quad v_{i+1}&\leftarrow\min\Big(v_{i+1},\ \sqrt{v_i^2+2a_{acc}\Delta s}\Big)\\
\text{backward:}\quad v_i&\leftarrow\min\Big(v_i,\ \sqrt{v_{i+1}^2+2a_{dec}\Delta s}\Big)
\end{aligned}
$$

The forward pass prevents the car from accelerating too hard out of a corner, and the backward pass makes it brake early enough before one. Each pass lowers a speed only when a constraint requires it, so the result is the fastest profile that satisfies all three limits. The travel time is

$$
T=\sum_i\frac{2\Delta s}{v_i+v_{i+1}}
$$

**Combined grip.** Near the limit, longitudinal and lateral forces share the same friction. Replace the constant $a_{acc}$ and $a_{dec}$ with $a_x(v)=a_{x,max}\sqrt{1-(v^2\kappa/a_{y,max})^2}$.

## Collision checking

### Covering the car with circles

A distance field stores the distance from each cell to the nearest obstacle. With it, checking a circle takes one lookup. Split a car of length $\ell$ and width $w$ into $n$ equal rectangles along its length and circumscribe each one:

$$
r=\sqrt{\Big(\frac{\ell}{2n}\Big)^2+\Big(\frac w2\Big)^2},\qquad
\text{center spacing}=\frac{\ell}{n}
$$

The circles cover the whole car, so the check never misses a collision. It is conservative by $r-w/2$ on each side, which shrinks as $n$ grows. Three circles are enough for many cars.

### Space needed in a turn

Let the rear-axle center follow a radius $R$, and let the front bumper be a distance $a_f$ ahead of the rear axle. The ICR is on the rear-axle line, so the closest point of the car is the inner side at the rear axle, and the farthest is usually the outer front corner:

$$
R_{in}=R-\frac w2,\qquad R_{out}=\sqrt{\Big(R+\frac w2\Big)^2+a_f^2}
$$

The swept width $R_{out}-R_{in}$ is larger than $w$. This explains why a path that is clear for the rear axle can still hit an obstacle with the front corner.

## Overview

| Method | Properties | Typical use |
| --- | --- | --- |
| Dubins | Shortest forward-only path, no obstacles | Connecting two poses |
| Reeds–Shepp | Shortest path with reversing, no obstacles | Parking, Hybrid A\* heuristic |
| Hybrid A\* | Search over continuous poses | Unstructured areas with obstacles |
| Lattice / Frenet sampling | Generates candidates and selects by cost | Roads and tracks with a reference line |
| Optimization, such as TEB | Optimizes poses and timing directly | Local planning and obstacle avoidance |

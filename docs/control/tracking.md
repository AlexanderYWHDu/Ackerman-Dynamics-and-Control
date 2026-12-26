# Geometric Tracking and PID

Trajectory tracking is usually split into two loops: a longitudinal loop that controls speed and a lateral loop that controls steering. This page derives the common controllers for each and shows where their stability limits come from.

## Longitudinal control: PID

### A model of the speed loop

Near an operating point, motor back-EMF and friction both oppose motion roughly in proportion to speed. The response from motor command $u$ to speed $v$ is then close to first order:

$$
T\dot v+v=K_mu
$$

$K_m$ is the steady-state gain and $T$ the time constant. Both can be read from a step response.

### Why proportional control is not enough

With $u=K_p(v_{ref}-v)$ and constant $v_{ref}$, setting $\dot v=0$ gives $v=K_mK_p(v_{ref}-v)$, so the remaining error is

$$
e_v=v_{ref}-v=\frac{v_{ref}}{1+K_mK_p}
$$

A larger $K_p$ reduces the error but never removes it. An integral term does: at any equilibrium the integrator must be constant, which requires $e_v=0$.

### Choosing the PI gains

Use $u=K_pe_v+K_i\int e_v\,dt$. Substituting into the model and differentiating once, with $v_{ref}$ constant, gives

$$
T\ddot v+(1+K_mK_p)\dot v+K_mK_i\,v=K_mK_i\,v_{ref}
$$

Matching the left side to $\ddot v+2\zeta\omega_n\dot v+\omega_n^2v$ gives the gains for a chosen damping ratio and bandwidth:

$$
\boxed{\ K_p=\frac{2\zeta\omega_nT-1}{K_m},\qquad K_i=\frac{\omega_n^2T}{K_m}\ }
$$

Start with $\zeta\approx1$. A step in $v_{ref}$ also acts through $K_p$, which adds a zero to the response and can cause overshoot even with $\zeta=1$.

### Practical details

- **Feedforward.** Inverting the model gives $u_{ff}=(v_{ref}+T\dot v_{ref})/K_m$. Feedback then only corrects the model error.
- **Anti-windup.** When the command saturates, the integrator keeps growing although it has no effect. Feed the excess back with $\dot I=K_ie_v+k_{aw}(u_{sat}-u)$.
- **Derivative term.** The plant is first order, so the PI gains already place both closed-loop poles. A derivative term mostly amplifies encoder noise.

## Pure Pursuit

Pure Pursuit picks a goal point on the path at distance $l_d$ from the rear-axle center and steers along the circular arc that reaches it.

### Steering law

Put the origin at the rear-axle center with the $x$ axis along the heading. The goal point is $(x_g,y_g)$, at angle $\alpha$ from the heading, so $y_g=l_d\sin\alpha$ and $x_g^2+y_g^2=l_d^2$.

The rear axle moves along its heading, so the arc is tangent to the $x$ axis at the origin and its center is $(0,R)$. Requiring the goal to lie on the circle gives

$$
x_g^2+(y_g-R)^2=R^2
\;\Longrightarrow\; x_g^2+y_g^2=2Ry_g
\;\Longrightarrow\; l_d^2=2Ry_g
$$

The curvature is therefore proportional to the lateral offset of the goal point:

$$
\kappa=\frac1R=\frac{2y_g}{l_d^2}=\frac{2\sin\alpha}{l_d}
$$

The kinematic model gives $\tan\delta=L\kappa$, so

$$
\boxed{\ \delta=\arctan\frac{2L\sin\alpha}{l_d}\ }
$$

### Behavior near a straight path

Let the path be the $x$ axis, and let the car have a small lateral offset $y$ and heading $\psi$. The goal is about $l_d$ ahead, and its lateral position in the car frame is $y_g\approx-y-l_d\psi$. Using distance $s$ as the independent variable, with $y'=\psi$ and $\psi'=\kappa$:

$$
y''=\frac{2y_g}{l_d^2}
\quad\Longrightarrow\quad
y''+\frac{2}{l_d}\,y'+\frac{2}{l_d^2}\,y=0
\tag{1}
$$

Comparing with $y''+2\zeta\omega_ny'+\omega_n^2y=0$:

$$
\omega_n=\frac{\sqrt2}{l_d}\ \text{(rad/m)},\qquad \zeta=\frac{1}{\sqrt2}\approx0.71
$$

The damping ratio does not depend on any parameter. The lookahead distance only scales the convergence distance. With an ideal actuator, Pure Pursuit on a straight path is well damped for every $l_d$.

### Why a short lookahead oscillates

The oscillation seen in practice comes from delay. Model the steering servo as a first-order lag with time constant $\tau$. Over distance, the lag length is $v\tau$:

$$
v\tau\,\kappa'+\kappa=\kappa_{cmd}
$$

Since $\kappa=y''$, equation (1) becomes third order:

$$
v\tau\,y'''+y''+\frac2{l_d}y'+\frac2{l_d^2}y=0
$$

For $a_3s^3+a_2s^2+a_1s+a_0$ with positive coefficients, the Routh criterion requires $a_2a_1>a_3a_0$:

$$
\frac{2}{l_d}>v\tau\cdot\frac{2}{l_d^2}
\quad\Longrightarrow\quad
\boxed{\ l_d>v\tau\ }
$$

The lookahead must be longer than the distance traveled during the steering lag. This is the reason for the usual speed-dependent rule $l_d=\max(l_{min},\,k_vv)$. The gain $k_v$ must be larger than $\tau$, with a clear margin. Solving the cubic numerically shows how damping recovers as the ratio grows:

| $l_d/(v\tau)$ | 1 | 2 | 3 | 5 |
| --- | --- | --- | --- | --- |
| Damping ratio of the oscillating mode | 0 | 0.20 | 0.36 | 0.60 |

### Why a long lookahead cuts corners

Let the path be a gently curved line $y_p(s)$. The goal is now at $y_g\approx y_p(s+l_d)-y-l_d\psi$. Define the offset $\varepsilon=y-y_p$, positive to the left, and expand $y_p(s+l_d)$ in a Taylor series:

$$
y_p(s+l_d)=y_p+l_dy_p'+\tfrac12l_d^2y_p''+\tfrac16l_d^3y_p'''+\cdots
$$

The first three terms cancel against the matching terms in $\varepsilon$, which leaves

$$
\varepsilon''+\frac2{l_d}\varepsilon'+\frac2{l_d^2}\varepsilon=\frac{l_d}{3}y_p'''+\cdots
$$

Since $y_p''\approx\kappa_p$, the forcing is the *rate of change* of path curvature. When it varies slowly, the offset settles at

$$
\boxed{\ \varepsilon\approx\frac{l_d^3}{6}\,\frac{d\kappa_p}{ds}\ }
$$

Two conclusions follow:

- On a straight line or a circle, curvature is constant and the steady-state error is zero.
- Entering a left turn, $\kappa_p$ increases and $\varepsilon>0$, so the car moves to the inside. The effect grows with the *cube* of the lookahead distance.

## Stanley

Stanley uses the **front-axle center** as the reference point. Take the nearest path point, with tangent direction $\psi_{ref}$, and define

- the heading error $\psi_e=\psi_{ref}-\psi$, wrapped to $(-\pi,\pi]$, and
- the cross-track error $e$, positive when the path is to the left of the front axle.

### Error dynamics

Without slip, the front axle moves in the direction the front wheel points, $\psi+\delta$, at speed $v_f=v/\cos\delta$. Its velocity component perpendicular to the path is $v_f\sin(\psi+\delta-\psi_{ref})$ to the left. Moving left reduces $e$, so

$$
\dot e=-v_f\sin(\delta-\psi_e)
\tag{2}
$$

This is exact, also on a curved path, because motion along the path does not change the distance to the nearest point.

### Steering law

Equation (2) suggests canceling the heading error and adding a term that depends on $e$:

$$
\delta=\psi_e+\arctan\frac{ke}{v}
$$

Using $\sin(\arctan z)=z/\sqrt{1+z^2}$, the closed loop becomes

$$
\dot e=-\frac{v_f}{v}\cdot\frac{ke}{\sqrt{1+(ke/v)^2}}
$$

Take $V=\tfrac12e^2$ as a Lyapunov function. Then $\dot V=e\dot e<0$ for every $e\neq0$, so the error decreases from any starting distance as long as the steering does not saturate. The convergence has two regimes:

| Error | Approximation | Behavior |
| --- | --- | --- |
| Small, $k\lvert e\rvert\ll v$ | $\dot e\approx-ke$ | Exponential decay with time constant $1/k$ |
| Large, $k\lvert e\rvert\gg v$ | $\dot e\approx-v_f\operatorname{sign}(e)$ | The front wheel points straight at the path |

At low speed $ke/v$ becomes very sensitive to noise, so a softening constant $k_s>0$ is added:

$$
\boxed{\ \delta=\psi_e+\arctan\frac{ke}{k_s+v}\ }
$$

The effective gain for small errors is then $kv/(k_s+v)$.

### Effect of steering lag

Linearize for small errors on a straight path, with $\delta$ following its command through a first-order lag $\tau$, and set $k_s=0$:

$$
\dot e=v(\psi_e-\delta),\qquad
\dot\psi_e=-\frac vL\delta,\qquad
\tau\dot\delta=\psi_e+\frac kve-\delta
$$

Eliminating the variables gives the characteristic polynomial

$$
\tau s^3+s^2+\Big(\frac vL+k\Big)s+\frac{kv}{L}=0
$$

The Routh criterion $\frac vL+k>\tau\frac{kv}{L}$, divided by $kv/L$, becomes

$$
\boxed{\ \tau<\frac Lv+\frac1k\ }
$$

Both terms are time constants: $L/v$ belongs to the heading response and $1/k$ to the cross-track response. If $\tau<L/v$, every gain is stable. At higher speed the gain is limited to $k<1/(\tau-L/v)$.

### Rear-axle offset in a turn

When the front axle follows a circle of radius $R_p$ exactly, the rear axle follows a smaller circle. The two axles and the turning center form a right triangle with legs $L$ and $R_r$, so $R_r=\sqrt{R_p^2-L^2}$. The rear axle is inside the path by

$$
R_p-\sqrt{R_p^2-L^2}\approx\frac{L^2}{2R_p}
$$

This is geometry, not a tuning error. Pure Pursuit makes the opposite choice: it keeps the rear axle on the path and lets the front axle run wide.

## Comparison

| | Pure Pursuit | Stanley |
| --- | --- | --- |
| Reference point | Rear-axle center | Front-axle center |
| Main parameter | Lookahead distance $l_d$ | Gain $k$ |
| Path information used | Position of the goal point | Position and tangent of the nearest point |
| Stability with steering lag | $l_d>v\tau$ | $\tau<L/v+1/k$ |
| Tracking error source | Changing curvature, $\propto l_d^3$ | Steering lag and noise in path tangent |

Both stability limits are linear results for a straight path without steering saturation. Try them in the [interactive simulator](./simulator).

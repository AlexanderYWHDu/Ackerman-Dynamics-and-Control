# Geometric Steering

<script setup>
import PursuitFigure from '../.vitepress/demos/PursuitFigure.vue'
import PursuitDemo from '../.vitepress/demos/PursuitDemo.vue'
import LookaheadDemo from '../.vitepress/demos/LookaheadDemo.vue'
import CornerDemo from '../.vitepress/demos/CornerDemo.vue'
import StanleyFigure from '../.vitepress/demos/StanleyFigure.vue'
import StanleyDemo from '../.vitepress/demos/StanleyDemo.vue'
import AxleOffsetFigure from '../.vitepress/demos/AxleOffsetFigure.vue'
</script>

The car knows the path it should follow and its own position. Which steering angle keeps it on the path? The two controllers on this page answer with geometry alone:

- **Pure Pursuit** picks a point on the path ahead and steers toward it.
- **Stanley** looks at the path right next to the front axle, and corrects the direction and the distance.

Neither needs masses or tire data. The interesting part is what happens when the steering is not infinitely fast. Both controllers then have a stability limit, and with the Routh criterion we can compute it.

<span id="longitudinal-control-pid"></span><span id="a-model-of-the-speed-loop"></span><span id="why-proportional-control-is-not-enough"></span><span id="choosing-the-pi-gains"></span><span id="practical-details"></span>

The steering works together with a [speed controller](./speed), which has its own page. Here the speed is constant.

## Pure Pursuit

A human driver looks at a point some distance down the road and steers toward it. Pure Pursuit does the same. It chooses the **goal point**, which is the point on the path at a distance $l_d$ from the center of the rear axle. This **lookahead distance** is the only parameter.

### Steering law

With a constant steering angle, the car drives along a circle. So the question is: which circle leads from the rear axle to the goal?

<PursuitFigure />

Use the car's own axes, with the origin at the rear axle $P$ and $x$ pointing forward. Let the goal be at $(x_g,y_g)$. Its distance is $l_d$, so

$$
x_g^2+y_g^2=l_d^2
$$

The rear axle can only move along its heading, as the [no-slip constraint](../modeling/kinematics#the-no-slip-constraint) says. The circle must therefore touch the $x$ axis at the origin, and its center is straight to the left at $(0,R)$. The goal lies on the circle if its distance to the center is $R$:

$$
x_g^2+(y_g-R)^2=R^2
$$

Multiply out. The $R^2$ on both sides cancels, and $x_g^2+y_g^2$ is $l_d^2$:

$$
l_d^2=2Ry_g
$$

Let $\alpha$ be the angle between the heading and the line to the goal. Then $y_g=l_d\sin\alpha$, and the curvature of the circle is

$$
\kappa=\frac1R=\frac{2y_g}{l_d^2}=\frac{2\sin\alpha}{l_d}
\tag{1}
$$

The [bicycle model](../modeling/kinematics#turning-radius-and-curvature) needs the steering angle $\tan\delta=L\kappa$ to drive a curvature $\kappa$. So

$$
\boxed{\ \delta=\arctan\frac{2L\sin\alpha}{l_d}\ }
$$

::: tip Example
The car is parallel to a straight path and 25 cm to the right of it. With $l_d=0.8$ m, $\sin\alpha=0.25/0.8=0.31$, and $\delta=\arctan(2\cdot0.3\cdot0.31/0.8)=13°$.
:::

The car does not follow this circle to the end. It computes a new goal and a new angle many times per second, so the goal keeps moving ahead of the car. In the demo, see how the angle depends on the lookahead distance.

<PursuitDemo />

### How the car returns to the path {#behavior-near-a-straight-path}

Now let the controller run. Does the car return smoothly, or does it swing from side to side?

Take the $x$ axis as the path. The car is at a small offset $y$, positive to the left, and has a small heading $\psi$. We need three equations.

**The goal seen from the car.** The goal is about $l_d$ further along the path. Seen from the car, it is lower by $y$. In addition, a car that points to the left by $\psi$ sees everything ahead shifted to the right by about $l_d\psi$. Together,

$$
y_g\approx-y-l_d\psi
$$

**The motion of the car.** Use the distance $s$ along the path instead of time, and write a prime for $d/ds$. This makes the speed disappear. For small angles, $y'=\sin\psi\approx\psi$. The curvature is by definition the change of heading per distance, $\psi'=\kappa$. So $y''=\kappa$.

**The controller.** Equation (1) says $\kappa=2y_g/l_d^2$.

Insert the first and the third into the second:

$$
y''=\frac{2}{l_d^2}\,(-y-l_dy')
\quad\Longrightarrow\quad
y''+\frac{2}{l_d}\,y'+\frac{2}{l_d^2}\,y=0
\tag{2}
$$

Compare this with the standard form $y''+2\zeta\omega_ny'+\omega_n^2y=0$:

$$
\omega_n=\frac{\sqrt2}{l_d},\qquad \zeta=\frac{1}{\sqrt2}\approx0.71
$$

The damping ratio is always 0.71, whatever $l_d$ is. That is a good value, with an overshoot of only 4%. The eigenvalues are $(-1\pm j)/l_d$, so the swing shrinks to 37% over each distance $l_d$. The lookahead distance sets only the scale: a car that looks twice as far ahead needs twice the distance to return.

### Why a short lookahead oscillates

By (2), a very short lookahead would be best. A real car that tries this starts to weave, and at high speed it goes out of control. Something is missing in the model.

What is missing is **delay**. The servo cannot turn the wheels instantly. Model it as a first-order lag with the time constant $\tau$, like the [motor](./speed#model), so that the actual curvature $\kappa$ follows the commanded one:

$$
\tau\dot\kappa+\kappa=\kappa_{cmd}
$$

During the time $\tau$, the car drives a distance $v\tau$. With $\dot\kappa=v\kappa'$, the lag expressed in distance is

$$
v\tau\,\kappa'+\kappa=\kappa_{cmd}
$$

The motion still gives $\kappa=y''$. The controller now sets only the command, $\kappa_{cmd}=-\frac2{l_d^2}(y+l_dy')$. Insert both, and the equation becomes third order:

$$
v\tau\,y'''+y''+\frac2{l_d}y'+\frac2{l_d^2}y=0
\tag{3}
$$

The [Routh criterion](../background/linear-systems#stability-without-computing-the-eigenvalues) for three states says that this is stable when $a_2a_1>a_3a_0$:

$$
1\cdot\frac{2}{l_d}>v\tau\cdot\frac{2}{l_d^2}
\quad\Longrightarrow\quad
\boxed{\ l_d>v\tau\ }
$$

**The lookahead must be longer than the distance driven during the steering lag.** Otherwise the car reaches the goal point before the wheels have turned. The correction arrives too late, pushes the car past the path, and the next correction is too late again.

At the limit, the car oscillates forever. In practice you want a clear margin. Solving (3) numerically shows how much the ratio helps:

| $l_d/(v\tau)$ | 1 | 2 | 3 | 5 | no lag |
| --- | --- | --- | --- | --- | --- |
| Damping ratio | 0 | 0.20 | 0.36 | 0.60 | 0.71 |

<LookaheadDemo />

The limit grows with the speed. This is the reason for the usual rule

$$
l_d=\max(l_{min},\,k_vv)
$$

where $k_v$ is a time, and should be at least 3 to 5 times $\tau$.

::: tip Example
A servo with $\tau=0.1$ s at 3 m/s gives $v\tau=0.3$ m. The car is unstable below this lookahead and weaves noticeably at 0.6 m. With $l_d=1.5$ m it is well damped.
:::

### Why a long lookahead cuts corners

So why not always look far ahead? Because the goal is then already around the corner, and the car takes a shortcut toward it. Drive the corner in the demo with a short and a long lookahead.

<CornerDemo />

The rest of this section explains the formula that the demo compares with. Let the path be a gently curved line $y_p(s)$, and let $\varepsilon=y-y_p$ be the offset of the car from it, positive to the left. The goal is now at the height $y_p(s+l_d)$ instead of zero:

$$
y_g\approx y_p(s+l_d)-y-l_dy'
$$

A Taylor series expresses the height of the path at the goal with its derivatives at the car:

$$
y_p(s+l_d)=y_p+l_dy_p'+\tfrac12l_d^2y_p''+\tfrac16l_d^3y_p'''+\cdots
$$

Combine the two. The first two terms of the series turn $y$ and $y'$ into $\varepsilon$ and $\varepsilon'$:

$$
y_g\approx-\varepsilon-l_d\varepsilon'+\tfrac12l_d^2y_p''+\tfrac16l_d^3y_p'''
$$

Insert this into $y''=2y_g/l_d^2$. The third term becomes exactly $y_p''$, so it combines with $y''$ to $\varepsilon''$:

$$
\varepsilon''+\frac2{l_d}\varepsilon'+\frac2{l_d^2}\varepsilon=\frac{l_d}{3}\,y_p'''
$$

The left side is the same as in (2). The right side is new. For a gently curved path, $y_p''$ is the curvature $\kappa_p$, so $y_p'''$ is the *change* of the curvature along the path. If it stays constant for a while, $\varepsilon$ settles, its derivatives vanish, and

$$
\boxed{\ \varepsilon\approx\frac{l_d^3}{6}\,\frac{d\kappa_p}{ds}\ }
$$

This tells you two things:

- On a straight line and on a circle, the curvature does not change, and the car follows the path exactly. The error appears only where a curve begins or ends. At the start of a left turn, $\kappa_p$ grows, so $\varepsilon>0$, and the car moves to the inside.
- The error grows with the *cube* of the lookahead distance. Twice the distance means eight times the error.

::: tip Example
In the demo, the curvature rises from 0 to 1 per meter over a distance of 1 m, so $d\kappa_p/ds=1$ m⁻². For $l_d=0.6$ m, the formula gives 3.6 cm, and the simulation 3.1 cm. For $l_d=1.2$ m, it gives 29 cm, and the simulation only 15 cm. The formula assumes that the curve changes little within one lookahead distance, which is no longer true there.
:::

So the lookahead distance is a compromise. It must be long enough for the lag of the steering, and short enough for the corners.

## Stanley

Stanley was the car that won the DARPA Grand Challenge in 2005, and its controller took over the name. It uses the center of the **front axle** as the reference point and the nearest point of the path, not one further ahead. It needs two errors:

- the **heading error** $\psi_e=\psi_{ref}-\psi$, the angle from the car's heading to the direction of the path, and
- the **cross-track error** $e$, the distance to the path, positive when the path is to the left.

<StanleyFigure />

### How the distance changes {#error-dynamics}

Why the front axle? Because the front wheel moves in the direction in which it points, and we choose this direction. Without slip, the front axle moves in the direction $\psi+\delta$. Its speed is $v_f=v/\cos\delta$, because its part along the car, $v_f\cos\delta$, must equal the speed $v$ of the rear axle.

Compare the direction of motion with the direction of the path. The angle between them is

$$
(\psi+\delta)-\psi_{ref}=\delta-\psi_e
$$

The part of the velocity perpendicular to the path, counted to the left, is $v_f\sin(\delta-\psi_e)$. Moving left toward the path reduces $e$, so

$$
\dot e=-v_f\sin(\delta-\psi_e)
\tag{4}
$$

This also holds on a curved path. Driving along the path does not change the distance to its nearest point.

### Steering law {#steering-law-1}

Equation (4) almost tells you what to do. With $\delta=\psi_e$, the front wheel is parallel to the path, and the distance stays constant. To reduce the distance, turn the wheel further toward the path, and turn it more if the distance is larger:

$$
\delta=\psi_e+\arctan\frac{ke}{v}
$$

The gain $k$ has the unit 1/s. Dividing by $v$ makes the car steer more gently at high speed. The arctangent keeps this correction below 90°, however far away the path is.

To see what this does, insert it into (4). With $\sin(\arctan z)=z/\sqrt{1+z^2}$ (draw a right triangle with the sides 1 and $z$),

$$
\dot e=-v_f\,\frac{ke/v}{\sqrt{1+(ke/v)^2}}
\tag{5}
$$

The right side always has the opposite sign of $e$, so the distance shrinks from any starting point. It does so in two ways:

| Distance | Equation (5) becomes | What you see |
| --- | --- | --- |
| Large, $k\lvert e\rvert\gg v$ | $\dot e\approx\mp v_f$ | The front wheel points straight at the path |
| Small, $k\lvert e\rvert\ll v$ | $\dot e\approx-ke$ | The distance decays exponentially with the time constant $1/k$ |

This assumes that the wheels can turn that far. With a steering limit, the car first drives an arc.

At very low speed, $ke/v$ becomes huge, and small measurement errors make the steering jump. A small constant $k_s>0$ prevents this:

$$
\boxed{\ \delta=\psi_e+\arctan\frac{ke}{k_s+v}\ }
$$

### Effect of steering lag

As with Pure Pursuit, a slow servo limits the gain. Set $k_s=0$ and look at small errors on a straight path. There $\psi_{ref}$ is constant, so $\dot\psi_e=-\dot\psi=-\frac vL\delta$. The steering angle follows its command $\psi_e+\frac kve$ with a lag. This gives three linear equations:

$$
\dot e=v(\psi_e-\delta),\qquad
\dot\psi_e=-\frac vL\delta,\qquad
\tau\dot\delta=\psi_e+\frac kve-\delta
$$

Their characteristic polynomial is

$$
\tau s^3+s^2+\Big(\frac vL+k\Big)s+\frac{kv}{L}
\tag{6}
$$

::: details Derivation of the polynomial
Look for solutions in which $e$, $\psi_e$ and $\delta$ are all proportional to $e^{st}$. A derivative then becomes a multiplication by $s$. The second equation gives $\psi_e=-\frac{v}{Ls}\delta$. The first gives

$$
e=\frac vs(\psi_e-\delta)=-\frac vs\Big(\frac{v}{Ls}+1\Big)\delta
$$

Insert both into the third equation, $(\tau s+1)\delta=\psi_e+\frac kve$, and divide by $\delta$:

$$
\tau s+1=-\frac{v}{Ls}-\frac ks\Big(\frac{v}{Ls}+1\Big)
$$

Multiply by $s^2$ and move everything to the left side. The result is (6).
:::

The Routh criterion $a_2a_1>a_3a_0$ requires $\frac vL+k>\tau\frac{kv}L$. Divide by $\frac{kv}L$:

$$
\boxed{\ \frac1k+\frac Lv>\tau\ }
$$

The left side contains two times. $1/k$ is the time in which the distance decays, and $L/v$ is the time in which the car drives one wheelbase. Together they must be longer than the lag. At low speed, $L/v$ alone is enough, and every gain is stable. At higher speed, the gain has the limit $k<1/(\tau-L/v)$.

<StanleyDemo />

::: tip Example
At 1 m/s, $L/v=0.3$ s. With a very slow servo, $\tau=0.5$ s, the gain must stay below $1/(0.5-0.3)=5$ 1/s. With $\tau=0.1$ s and 1 m/s, there is no limit. At 6 m/s, the same servo has the limit $1/(0.1-0.05)=20$ 1/s.
:::

### Rear-axle offset in a turn

In a turn, the front axle follows the path, but the rear axle does not.

<AxleOffsetFigure />

The rear axle moves along the car, so the line from the turning center to the rear axle is perpendicular to the car. The turning center and the two axles form a right triangle, and Pythagoras gives $R_r=\sqrt{R_p^2-L^2}$. The rear axle is inside the path by

$$
R_p-\sqrt{R_p^2-L^2}\approx\frac{L^2}{2R_p}
$$

For $R_p=1$ m, this is about 4.5 cm. No tuning can remove it, because it is pure geometry. Pure Pursuit makes the opposite choice: its rear axle stays on the path, and the front axle runs wide.

## Comparison

| | Pure Pursuit | Stanley |
| --- | --- | --- |
| Reference point | Rear-axle center | Front-axle center |
| Main parameter | Lookahead distance $l_d$ | Gain $k$ |
| Uses from the path | Position of a point ahead | Position and direction of the nearest point |
| Stable with steering lag if | $l_d>v\tau$ | $1/k+L/v>\tau$ |
| Typical error | Cuts corners, $\propto l_d^3$ | Reacts to noise in the path direction |

Both limits hold for small errors on a straight path. Both controllers also assume that the tires do not slip, so they get worse in fast turns. Compare them on a curved path in the [interactive simulator](./simulator). The [next page](./optimal) uses the dynamic model instead, which includes slip.

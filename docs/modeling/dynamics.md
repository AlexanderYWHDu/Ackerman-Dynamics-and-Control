# Dynamics

<script setup>
import BifilarFigure from '../.vitepress/demos/BifilarFigure.vue'
import HandlingDemo from '../.vitepress/demos/HandlingDemo.vue'
import SlipFigure from '../.vitepress/demos/SlipFigure.vue'
import SlopeFigure from '../.vitepress/demos/SlopeFigure.vue'
import TireDemo from '../.vitepress/demos/TireDemo.vue'
</script>

At low speed, a car goes where its wheels point. At higher speed, it needs a noticeable side force to follow a curve, and a tire delivers side force only when it slips a little sideways. The [kinematic model](./kinematics) does not allow for that. This page builds a model that does.

The model has two states: how fast the car moves sideways, and how fast it turns. It is built in four steps:

1. **Newton's law** gives the motion that results from the tire forces.
2. **Geometry** gives the slip of each tire from the motion.
3. **A tire model** gives the force from the slip.
4. Putting the three together gives a linear system $\dot{\mathbf x}=A\mathbf x+B\delta$.

With that system in hand, eigenvalues explain why some cars become unstable at high speed.

**Assumptions:** the car moves in a plane, the left and right wheels of each axle are combined into one, the forward speed $v_x$ is constant, and all angles are small. The body does not roll, and the load on the tires does not shift.

::: info The example car
The examples use rounded values for a 1:10 scale car, similar to the one in the [game](../game).

| Symbol | Meaning | Value |
| --- | --- | --- |
| $m$ | Mass | 3 kg |
| $I_z$ | Yaw moment of inertia, the resistance to being turned | 0.05 kg·m² |
| $l_f,\ l_r$ | Distance from the center of gravity (CG) to the front and rear axles | 0.15 m each |
| $C_f,\ C_r$ | Cornering stiffness of the front and rear axles, explained [below](#tire-force) | 180 and 195 N/rad |
:::

## Step 1: from forces to motion {#newton-euler-equations-in-the-body-frame}

### Acceleration in a turning frame

The velocity of the CG is described in body axes, because that is how the tires feel it:

$$
\mathbf V=v_x\,\mathbf e_x+v_y\,\mathbf e_y
$$

Here $v_x$ is the forward speed and $v_y$ the speed to the left. Newton's law needs the acceleration, which is the derivative of $\mathbf V$. The axes turn with the car at the **yaw rate** $r=\dot\psi$, so they have derivatives too. The kinematics page found [$\dot{\mathbf e}_x=r\,\mathbf e_y$ and $\dot{\mathbf e}_y=-r\,\mathbf e_x$](./kinematics#how-the-body-axes-change). With the product rule,

$$
\begin{aligned}
\dot{\mathbf V}&=\dot v_x\,\mathbf e_x+v_x\,\dot{\mathbf e}_x+\dot v_y\,\mathbf e_y+v_y\,\dot{\mathbf e}_y\\
&=(\dot v_x-v_yr)\,\mathbf e_x+(\dot v_y+v_xr)\,\mathbf e_y
\end{aligned}
$$

The sideways acceleration has two parts. The first, $\dot v_y$, is easy to expect. The second, $v_xr$, is there even when $v_y$ does not change. It is the centripetal acceleration: a car that drives at $v_x$ and turns at $r$ keeps changing the *direction* of its velocity, and that takes a force.

::: tip Example
At $v_x=2$ m/s and $r=1.5$ rad/s, $v_xr=3$ m/s². The tires must push the 3 kg car sideways with 9 N, although it never moves sideways relative to its own body.
:::

### The two equations of motion

<SlipFigure />

The forces on the car act at the tires. Let $F_{yf}$ and $F_{yr}$ be the side forces of the front and rear axles. The rear force points exactly to the left of the car. The front force is perpendicular to the steered wheel, so only the part $F_{yf}\cos\delta$ points to the left of the car. If the front wheels are also driven or braked with a force $F_{xf}$, its part $F_{xf}\sin\delta$ is added. For small steering angles, $\cos\delta\approx1$ and $\sin\delta\approx0$, so the two side forces simply add up.

Two laws give the motion. The sum of the forces equals mass times acceleration. The sum of the moments about the CG equals the moment of inertia times the angular acceleration $\dot r$. The front force acts $l_f$ ahead of the CG and turns the car to the left, and the rear force acts $l_r$ behind it and turns the car to the right:

$$
\begin{aligned}
m(\dot v_y+v_xr)&=F_{yf}+F_{yr}\\
I_z\dot r&=l_fF_{yf}-l_rF_{yr}
\end{aligned}
\tag{1}
$$

## Step 2: slip angles {#slip-angles}

The **slip angle** $\alpha$ of a wheel is the angle between the direction in which it moves and the direction in which it points. A slip angle of zero means perfect rolling, which is what the kinematic model assumes everywhere.

To find it, we need the velocity of each axle. The [velocity formula](./kinematics#the-velocity-formula) with the CG as reference point, $u=v_x$ and $w=v_y$, gives for the front axle ($a=l_f$) and the rear axle ($a=-l_r$)

$$
\mathbf v_f=(v_x,\ v_y+l_fr),\qquad \mathbf v_r=(v_x,\ v_y-l_rr)
$$

In words: when the car turns left, its front swings to the left and its rear to the right. The direction of each velocity is the arctangent of its sideways part over its forward part. The front wheel points along $\delta$, and the rear wheel along $0$. Subtract the direction of motion from the direction of pointing, and use $\arctan z\approx z$ for small angles:

$$
\begin{aligned}
\alpha_f&=\delta-\arctan\frac{v_y+l_fr}{v_x}\approx\delta-\frac{v_y+l_fr}{v_x}\\
\alpha_r&=0-\arctan\frac{v_y-l_rr}{v_x}\approx-\frac{v_y-l_rr}{v_x}
\end{aligned}
\tag{2}
$$

With this choice of sign, a positive slip angle gives a force to the left. Other books use the opposite sign.

## Step 3: tire force {#tire-force}

### Why slip produces force

Rubber bends. Picture the tread as a row of small elastic bristles, like a brush. As the wheel rolls, a new bristle touches the road at the front end of the contact patch. If the wheel slips sideways, the tip of the bristle stays where it touched the road while its root moves on with the wheel, so the bristle bends more and more until it leaves the road at the rear end. A bent bristle pushes sideways, and the sum over all bristles is the side force.

This is the **brush model**. The left plot shows the force along the contact patch.

<TireDemo />

### Small slip: a linear law

At a distance $\xi$ from the front end, a bristle has been bending for that distance, so it is deflected by $\xi\tan\alpha$. Let $c_p$ be the stiffness of the bristles per unit length and $2a$ the length of the patch. Adding up all bristles gives

$$
F_y=\int_0^{2a}c_p\,\xi\tan\alpha\,d\xi=2c_pa^2\tan\alpha\approx C_\alpha\,\alpha,
\qquad C_\alpha=2c_pa^2
$$

The force is proportional to the slip angle. The constant $C_\alpha$ is called the **cornering stiffness**. A stiff tire needs little slip to deliver a given force. For the two axles,

$$
F_{yf}=C_f\alpha_f,\qquad F_{yr}=C_r\alpha_r
\tag{3}
$$

where $C_f$ and $C_r$ include both tires of an axle.

### Large slip: the force has a limit

Friction cannot hold a bristle that is bent too far. It lets go and slides. How much friction can hold depends on how hard the bristle is pressed onto the road, and the load is not spread evenly. It is largest in the middle of the patch and falls to zero at both ends, which is the dashed curve in the demo. At the rear end, the bristles are bent the most and are hardly pressed down, so the sliding starts there. It spreads forward as the slip angle increases. When the whole patch slides, the force is $\mu F_z$, the friction coefficient times the load on the tire, and more slip no longer helps.

Working this out gives

$$
|F_y|=\mu F_z\big[1-(1-\lambda)^3\big],\qquad
\lambda=\frac{C_\alpha\tan|\alpha|}{3\mu F_z}\le1
$$

where $\lambda$ is the fraction of the patch that slides. For $\lambda\ge1$, the force stays at $\mu F_z$.

::: tip Example
The front axle of the example car carries $F_z=14.7$ N. With $\mu=1$:

| Slip angle | Linear law | Brush model |
| --- | --- | --- |
| 2° | 6.3 N | 5.4 N |
| 5° | 15.7 N | 10.8 N |
| 8° | 25.1 N | 13.6 N |
| 13.8° and more | | 14.7 N |

The linear law is useful up to a few degrees. Beyond that, it promises force that the tire does not have.
:::

::: details For the curious: derivation of the force limit
Assume a parabolic pressure that is zero at both ends and adds up to $F_z$:

$$
q(\xi)=\frac{3F_z}{4a^3}\,\xi(2a-\xi),\qquad \int_0^{2a}q\,d\xi=F_z
$$

A bristle sticks as long as its elastic force is below the available friction, and slides where $c_p\,\xi\tan|\alpha|=\mu q(\xi)$. Insert $q$, divide by $\xi$ and use $C_\alpha=2c_pa^2$. The solution is

$$
\xi_s=2a(1-\lambda),\qquad \lambda=\frac{C_\alpha\tan|\alpha|}{3\mu F_z}
$$

Bristles stick for $\xi<\xi_s$ and slide behind that point. The total force has a part from each region:

$$
\begin{aligned}
|F_y|&=\underbrace{\int_0^{\xi_s}c_p\,\xi\tan|\alpha|\,d\xi}_{3\mu F_z\lambda(1-\lambda)^2}
+\underbrace{\int_{\xi_s}^{2a}\mu q\,d\xi}_{\mu F_z(3\lambda^2-2\lambda^3)}\\
&=\mu F_z(3\lambda-3\lambda^2+\lambda^3)
=\mu F_z\big[1-(1-\lambda)^3\big]
\end{aligned}
$$
:::

### Measured tires and combined forces

In practice, tire data is often fitted with the **Magic Formula**, which has no physical derivation but the right shape:

$$
F_y=D\sin\!\big(C\arctan(B\alpha-E(B\alpha-\arctan B\alpha))\big)
$$

The four constants are fitted to measurements. $D$ is the largest force, $B$ sets the stiffness, $C$ the general shape and $E$ the curve near the peak. They have nothing to do with the matrices of the same names. The slope at $\alpha=0$ is $BCD$, which must equal the cornering stiffness $C_\alpha$.

A tire has only one supply of friction. Whatever it uses for braking or accelerating is missing for cornering:

$$
F_x^2+F_y^2\le(\mu F_z)^2
$$

This is called the **friction circle**. It is why braking hard in the middle of a curve makes a car run wide or spin.

## Step 4: the state-space model {#state-space-model}

Now combine the three steps. Insert the slip angles (2) into the tire law (3), and the forces into Newton's law (1). The first equation becomes

$$
m\dot v_y=\underbrace{C_f\Big(\delta-\frac{v_y+l_fr}{v_x}\Big)}_{F_{yf}}
\underbrace{{}-C_r\,\frac{v_y-l_rr}{v_x}}_{F_{yr}}-mv_xr
$$

Sort the right-hand side by $v_y$, $r$ and $\delta$, and divide by $m$:

$$
\dot v_y=-\frac{C_f+C_r}{mv_x}\,v_y-\Big(\frac{l_fC_f-l_rC_r}{mv_x}+v_x\Big)r+\frac{C_f}{m}\,\delta
$$

The second equation of (1) works in the same way:

$$
\begin{aligned}
I_z\dot r&=l_fC_f\Big(\delta-\frac{v_y+l_fr}{v_x}\Big)+l_rC_r\,\frac{v_y-l_rr}{v_x}\\
\dot r&=-\frac{l_fC_f-l_rC_r}{I_zv_x}\,v_y-\frac{l_f^2C_f+l_r^2C_r}{I_zv_x}\,r+\frac{l_fC_f}{I_z}\,\delta
\end{aligned}
$$

The difference $l_fC_f-l_rC_r$ appears twice. It compares the turning effect of the front tires with that of the rear tires, so we give it a name, the **balance** $\Gamma$:

$$
\Gamma=l_fC_f-l_rC_r
$$

Both equations are linear in the states $v_y$ and $r$ and the input $\delta$, so they fit into matrices:

$$
\boxed{\ 
\begin{bmatrix}\dot v_y\\\dot r\end{bmatrix}=
\begin{bmatrix}
-\dfrac{C_f+C_r}{mv_x} & -\dfrac{\Gamma}{mv_x}-v_x\\[2ex]
-\dfrac{\Gamma}{I_zv_x} & -\dfrac{l_f^2C_f+l_r^2C_r}{I_zv_x}
\end{bmatrix}
\begin{bmatrix}v_y\\r\end{bmatrix}+
\begin{bmatrix}\dfrac{C_f}{m}\\[2ex]\dfrac{l_fC_f}{I_z}\end{bmatrix}\delta\ }
\tag{4}
$$

This is the **dynamic bicycle model**. The entries have a meaning:

- **Diagonal entries.** They are always negative. Moving sideways creates slip that pushes back, and so does turning. The tires act like dampers.
- **Lower left entry.** It says how moving sideways makes the car turn. Its sign depends on the balance $\Gamma$. This sign decides whether the car is well behaved at high speed.
- **Speed.** $v_x$ appears in all four entries of $A$, so a car handles differently at every speed.

::: tip Example
For the example car at $v_x=2$ m/s,

$$
A=\begin{bmatrix}-62.5&-1.6\\22.5&-84.4\end{bmatrix},\qquad
B=\begin{bmatrix}60\\540\end{bmatrix}
$$

The eigenvalues are $-64$ and $-83$ 1/s. The slowest mode has a time constant of $1/64$ s, or 16 ms, so the car settles into a turn almost at once.
:::

### The low-speed limit

Most entries of $A$ contain $1/v_x$ and become very large at low speed. Large negative eigenvalues mean that the car reaches its steady turn almost instantly. In a steady turn of radius $R$, the tires must deliver the side force $mv_x^2/R$, which is tiny at low speed, so they hardly need to slip. The car therefore always stays close to the state in which both slip angles are zero. Set them to zero in (2):

$$
\alpha_r=0\Rightarrow v_y=l_rr,\qquad
\alpha_f=0\Rightarrow\delta=\frac{v_y+l_fr}{v_x}=\frac{(l_r+l_f)\,r}{v_x}=\frac{Lr}{v_x}
$$

The last result is $r=v_x\delta/L$, which is the kinematic model for small angles. The two models agree at low speed, as they should.

::: warning Simulating starts and stops
The same large eigenvalues cause trouble in a simulation. At $v_x=0.2$ m/s, the example car has an eigenvalue of $-847$ 1/s, and [forward Euler](../background/linear-systems#when-forward-euler-becomes-unstable) is unstable for steps longer than $2/847$ s, or 2.4 ms. At $v_x=0$, the model divides by zero. Switch to the kinematic model below a small speed.
:::

## Understeer and oversteer

How much do you have to steer to follow a given curve? For the kinematic model, the answer is $\delta\approx L/R$ at any speed. With slipping tires, it depends on the speed.

### Steady-state cornering

In a steady turn of radius $R$, nothing changes anymore, so $\dot v_y=\dot r=0$. The car covers a full circle at $r=v_x/R$, and its sideways acceleration is $a_y=v_xr=v_x^2/R$. The equations of motion (1) become

$$
F_{yf}+F_{yr}=ma_y,\qquad l_fF_{yf}=l_rF_{yr}
$$

These are two equations for two unknown forces. With $L=l_f+l_r$, the solution is

$$
F_{yf}=\frac{l_r}{L}ma_y,\qquad F_{yr}=\frac{l_f}{L}ma_y
$$

The axle that is closer to the CG carries more. The tire law (3) then gives the slip angles that produce these forces:

$$
\alpha_f=\frac{F_{yf}}{C_f}=\frac{ml_r}{LC_f}\,a_y,\qquad
\alpha_r=\frac{F_{yr}}{C_r}=\frac{ml_f}{LC_r}\,a_y
\tag{5}
$$

To bring in the steering angle, subtract the two slip angles in (2). The unknown $v_y$ cancels:

$$
\alpha_f-\alpha_r=\delta-\frac{(l_f+l_r)\,r}{v_x}=\delta-\frac LR
$$

Solve for $\delta$ and insert (5):

$$
\boxed{\ \delta=\frac LR+K_{us}a_y,\qquad
K_{us}=\frac mL\Big(\frac{l_r}{C_f}-\frac{l_f}{C_r}\Big)\ }
$$

The first term is the kinematic angle. The second is a correction for slip, and $K_{us}$ is called the **understeer gradient**. Bringing its two fractions to a common denominator shows how it is related to the balance $\Gamma$ of step 4:

$$
K_{us}=\frac mL\cdot\frac{l_rC_r-l_fC_f}{C_fC_r}=-\frac{m\Gamma}{LC_fC_r}
$$

The two always have opposite signs.

- **Understeer, $K_{us}>0$ and $\Gamma<0$.** The front tires slip more than the rear ones. The car turns less than you would expect, and you must steer more as you go faster.
- **Oversteer, $K_{us}<0$ and $\Gamma>0$.** The rear tires slip more. The rear of the car drifts outward, the car turns more than expected, and you must steer *less* as you go faster.
- **Neutral steer, $K_{us}=0$.** Both ends slip equally, and the steering angle does not depend on the speed.

::: tip Example
For the example car, $K_{us}=\frac{3}{0.3}\big(\frac{0.15}{180}-\frac{0.15}{195}\big)=0.00064$ rad·s²/m. At $a_y=5$ m/s², this adds only 0.2° of steering. The car is almost neutral. If the CG moves back to 60% of the wheelbase ($l_f=0.18$ m, $l_r=0.12$ m), $K_{us}$ becomes $-0.0026$, and the car oversteers.
:::

### Yaw-rate gain and stability

How strongly does the car respond to the steering? Write $1/R=r/v_x$ and $a_y=v_xr$ in the boxed formula and solve for the ratio of yaw rate to steering angle:

$$
\frac r\delta=\frac{v_x}{L+K_{us}v_x^2}
\tag{6}
$$

For an oversteering car, the second term in the denominator is negative. As the speed rises, the denominator shrinks and the car reacts ever more strongly. At some speed the denominator is zero, and the formula says that a tiny steering angle leads to an infinite yaw rate. This is the **critical speed**.

<HandlingDemo />

In the demo, move the CG back to 60% and raise the speed to 11 m/s. One of the eigenvalues moves to the right and crosses zero at the critical speed. We can show that this must happen.

By the [trace and determinant test](../background/linear-systems#stability-without-computing-the-eigenvalues), model (4) is stable exactly when $\operatorname{tr}A<0$ and $\det A>0$. The trace is the sum of the two negative diagonal entries, so the first condition always holds. For the determinant, a calculation shows that

$$
\det A=\frac{C_fC_rL}{mI_zv_x^2}\big(L+K_{us}v_x^2\big)
$$

The factor in front is positive. The bracket is the denominator of (6). So the car is stable if and only if

$$
L+K_{us}v_x^2>0
$$

::: details The calculation of the determinant
Multiply the diagonal entries of $A$ and subtract the product of the other two:

$$
\det A=\frac{(C_f+C_r)(l_f^2C_f+l_r^2C_r)}{mI_zv_x^2}
-\Big(\frac{\Gamma}{mv_x}+v_x\Big)\frac{\Gamma}{I_zv_x}
=\frac{(C_f+C_r)(l_f^2C_f+l_r^2C_r)-\Gamma^2}{mI_zv_x^2}-\frac{\Gamma}{I_z}
$$

Expand the numerator of the first fraction. The terms with $C_f^2$ and $C_r^2$ cancel, and what remains is

$$
C_fC_r(l_f^2+l_r^2+2l_fl_r)=C_fC_rL^2
$$

Finally, solve the relation between $K_{us}$ and $\Gamma$ for $\Gamma$:

$$
\Gamma=-\frac{K_{us}LC_fC_r}{m}
$$

Inserting both gives the result above.
:::

**What happens physically?** Suppose that a gust of wind makes an oversteering car drift to the left, so $v_y>0$. Both tires push back to the right. Because $\Gamma>0$, the front tires have the stronger effect on the rotation and turn the nose to the right, away from the direction of motion. This increases the slip, like an arrow that has its feathers at the front. At low speed, the damping of the tires against rotation is strong enough to stop this. It becomes weaker as the speed rises, because of the $1/v_x$ in $A$, and above the critical speed it is no longer enough. For an understeering car, the rear tires win and turn the nose into the direction of motion, like an arrow with its feathers at the back.

| Condition | Behavior | Consequence |
| --- | --- | --- |
| $K_{us}>0$ | Understeer | Stable at every speed. The response (6) is strongest at $v_{ch}=\sqrt{L/K_{us}}$ |
| $K_{us}=0$ | Neutral steer | Stable at every speed. The response grows in proportion to speed |
| $K_{us}<0$ | Oversteer | Unstable above $v_{cr}=\sqrt{-L/K_{us}}$, unless a controller or driver corrects it |

::: tip Example
With the CG at 60%, the example car has $v_{cr}=\sqrt{0.3/0.00256}=10.8$ m/s. Unstable does not mean impossible to drive. It means that someone has to steer all the time to keep the car straight. The [LQR](../control/optimal#lqr) on the next pages can do that.
:::

## Longitudinal dynamics

So far, the forward speed was constant. To change it, the motor has to overcome everything that holds the car back.

<SlopeFigure />

On a slope of angle $\theta$, the forces along the road are

- the tire force $F_x$, which drives the car,
- the air drag $\tfrac12\rho C_dAv_x^2$, which grows with the square of the speed. Here $\rho$ is the density of air, $A$ the area of the car seen from the front, and $C_d$ a number that describes how streamlined it is,
- the rolling resistance $C_{rr}mg\cos\theta$, which is proportional to the force that presses the car onto the road, with the rolling resistance coefficient $C_{rr}$, and
- the part of the weight that points down the slope, $mg\sin\theta$.

Newton's law along the road gives

$$
m\dot v_x=F_x-\tfrac12\rho C_dAv_x^2-C_{rr}mg\cos\theta-mg\sin\theta
$$

where the small coupling term $v_yr$ from step 1 is left out.

**From motor torque to tire force.** The motor torque does not reach the road completely, because part of it is needed to spin up the wheels, gears and motor. Let $T_w$ be the torque at the wheels, $r_w$ the wheel radius and $J$ the moment of inertia of all rotating parts, as felt at the wheel. The torque that is left over after $r_wF_x$ accelerates the rotation:

$$
J\dot\omega_w=T_w-r_wF_x
$$

If the wheel does not spin, $\omega_w=v_x/r_w$, and therefore

$$
F_x=\frac{T_w}{r_w}-\frac{J}{r_w^2}\dot v_x
$$

Insert this and move the term with $\dot v_x$ to the left:

$$
\boxed{\ \Big(m+\frac{J}{r_w^2}\Big)\dot v_x=\frac{T_w}{r_w}-\tfrac12\rho C_dAv_x^2-C_{rr}mg\cos\theta-mg\sin\theta\ }
$$

The rotating parts act like extra mass. For a motor with a gear ratio $N$, the rotor's own inertia counts $N^2$ times at the wheel, so this extra mass is easy to underestimate on a small geared car.

::: tip Example
The 3 kg car climbs a 5° slope at 5 m/s. Gravity holds it back with $3\cdot9.81\cdot\sin5°=2.6$ N. With $C_{rr}=0.03$, a typical value for soft tires, rolling costs 0.9 N. With $C_dA=0.02$ m² and $\rho=1.2$ kg/m³, drag costs only 0.3 N.
:::

## Measuring the parameters

**CG position.** Put each axle on a scale, on level ground. The scales show the masses $m_f$ and $m_r$. The car does not rotate, so the moments about the front axle cancel: $m_rg\,L=mg\,l_f$. The same about the rear axle gives

$$
l_f=\frac{m_r}{m}L,\qquad l_r=\frac{m_f}{m}L
$$

**Yaw inertia.** Hang the car from two vertical strings and let it swing around its vertical axis.

<BifilarFigure />

The strings have length $h$, and they are a distance $d$ apart with the CG in the middle. Turning the car by a small angle $\varphi$ moves each string end sideways by $\varphi d/2$. The string is then tilted by about $\frac{\varphi d}{2h}$. Each string carries half the weight, so the tilt creates a horizontal pull of $\frac{mg}{2}\cdot\frac{\varphi d}{2h}$, which acts at a distance $d/2$ from the center. Both strings together give

$$
I_z\ddot\varphi=-2\cdot\frac{mg}{2}\cdot\frac{\varphi d}{2h}\cdot\frac d2=-\frac{mgd^2}{4h}\,\varphi
$$

This is an oscillation $\ddot\varphi=-\omega^2\varphi$ with $\omega^2=\frac{mgd^2}{4hI_z}$. Measure its period $T=2\pi/\omega$ and solve for the inertia:

$$
I_z=\frac{mgd^2T^2}{16\pi^2h}
$$

For the example car with $h=0.5$ m and $d=0.25$ m, the period is about 1.5 s, which is easy to measure over ten swings.

**Cornering stiffness.** An inertial measurement unit (IMU) at the CG measures $a_y=\dot v_y+v_xr$ directly. Equations (1) and (3) are then linear in the two unknowns:

$$
\begin{bmatrix}ma_y\\I_z\dot r\end{bmatrix}=
\begin{bmatrix}\alpha_f&\alpha_r\\l_f\alpha_f&-l_r\alpha_r\end{bmatrix}
\begin{bmatrix}C_f\\C_r\end{bmatrix}
$$

Every sample adds two such rows. Collect many samples from several speeds, and find the $C_f$ and $C_r$ that fit all rows best, which is a least-squares problem. Steer gently, so that the tires stay in their linear range.

This needs $v_y$ to compute the slip angles, which is hard to measure on a small car. A simpler experiment is to drive circles at several speeds and plot $\delta-L/R$ against $a_y$. The slope is $K_{us}$. That is one number, so it gives one relation between $C_f$ and $C_r$, but not both values.

**Steering delay and offset.** Give a sudden steering command and record how long the wheels take to follow. For the offset, find the command at which the car drives straight.

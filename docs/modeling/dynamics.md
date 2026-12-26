# Dynamics

At higher speed the tires must slip sideways to generate cornering force, and the no-slip assumption of the [kinematic model](./kinematics) fails. This page derives the two-degree-of-freedom lateral model, often called the *dynamic bicycle model*.

**Assumptions:** planar motion, left and right wheels combined into one per axle, constant longitudinal speed $v_x$, small angles, no body roll and no load transfer.

## Newton–Euler equations in the body frame

Let the CG velocity be $\mathbf V=v_x\mathbf e_x+v_y\mathbf e_y$ and the yaw rate $r=\dot\psi$. The body axes rotate, so $\dot{\mathbf e}_x=r\,\mathbf e_y$ and $\dot{\mathbf e}_y=-r\,\mathbf e_x$. The product rule gives

$$
\dot{\mathbf V}=(\dot v_x-v_yr)\,\mathbf e_x+(\dot v_y+v_xr)\,\mathbf e_y
$$

The term $v_xr$ is the centripetal acceleration. It is present even when $v_y$ is constant.

The front tire force acts along the steered wheel axes, so its lateral component in the body frame is $F_{yf}\cos\delta+F_{xf}\sin\delta$. Newton's second law in the $y$ direction and the moment balance about the CG are

$$
\begin{aligned}
m(\dot v_y+v_xr)&=F_{yf}\cos\delta+F_{xf}\sin\delta+F_{yr}\\
I_z\dot r&=l_f\,(F_{yf}\cos\delta+F_{xf}\sin\delta)-l_rF_{yr}
\end{aligned}
$$

For small $\delta$ and a small front longitudinal force, $\cos\delta\approx1$ and $F_{xf}\sin\delta\approx0$:

$$
\begin{aligned}
m(\dot v_y+v_xr)&=F_{yf}+F_{yr}\\
I_z\dot r&=l_fF_{yf}-l_rF_{yr}
\end{aligned}
\tag{1}
$$

## Slip angles

The slip angle is the angle between where a wheel points and where it actually moves. The wheels are at $(l_f,0)$ and $(-l_r,0)$ relative to the CG, so by rigid-body motion their velocities in body axes are

$$
\mathbf v_f=(v_x,\ v_y+l_fr),\qquad \mathbf v_r=(v_x,\ v_y-l_rr)
$$

The front wheel points along $\delta$ and the rear wheel along $0$. Subtracting the direction of motion from the wheel heading gives

$$
\begin{aligned}
\alpha_f&=\delta-\arctan\frac{v_y+l_fr}{v_x}\approx\delta-\frac{v_y+l_fr}{v_x}\\
\alpha_r&=0-\arctan\frac{v_y-l_rr}{v_x}\approx-\frac{v_y-l_rr}{v_x}
\end{aligned}
\tag{2}
$$

With this sign convention, a positive slip angle produces a force to the left.

## Tire force

### Why it is linear for small slip

The brush model represents the tread as elastic bristles in a contact patch of length $2a$. A bristle attaches to the road at the leading edge. While it travels through the patch, its base follows the wheel heading and its tip stays on the road. At distance $\xi$ from the leading edge, its lateral deflection is therefore $\xi\tan\alpha$.

With lateral stiffness $c_p$ per unit length, the total force is

$$
F_y=\int_0^{2a}c_p\,\xi\tan\alpha\,d\xi=2c_pa^2\tan\alpha\approx C_\alpha\,\alpha,
\qquad C_\alpha=2c_pa^2
$$

This gives the linear law for each axle, with $C_f$ and $C_r$ covering both tires of the axle:

$$
F_{yf}=C_f\alpha_f,\qquad F_{yr}=C_r\alpha_r
\tag{3}
$$

### Why it saturates

A bristle slides once its elastic force exceeds the available friction. Assume a parabolic pressure distribution that carries the load $F_z$:

$$
q(\xi)=\frac{3F_z}{4a^3}\,\xi(2a-\xi),\qquad \int_0^{2a}q\,d\xi=F_z
$$

Sliding starts where $c_p\,\xi\tan|\alpha|=\mu q(\xi)$. Solving for $\xi$ gives

$$
\xi_s=2a(1-\lambda),\qquad \lambda=\frac{C_\alpha\tan|\alpha|}{3\mu F_z}
$$

Bristles stick for $\xi<\xi_s$ and slide behind that point. For $\lambda<1$, adding both parts gives

$$
\begin{aligned}
|F_y|&=\underbrace{\int_0^{\xi_s}c_p\,\xi\tan|\alpha|\,d\xi}_{3\mu F_z\lambda(1-\lambda)^2}
+\underbrace{\int_{\xi_s}^{2a}\mu q\,d\xi}_{\mu F_z(3\lambda^2-2\lambda^3)}\\
&=\mu F_z\big[1-(1-\lambda)^3\big]
\end{aligned}
$$

This has slope $C_\alpha$ at zero and reaches the friction limit $\mu F_z$ at $\lambda=1$, where the whole patch slides. The linear law overestimates the force well before that point.

### Empirical and combined models

The Magic Formula fits measured data with the same general shape:

$$
F_y=D\sin\!\big(C\arctan(B\alpha-E(B\alpha-\arctan B\alpha))\big)
$$

$D$ is the peak force. Differentiating at $\alpha=0$, the $E$ term vanishes and the slope is $BCD$, which must equal $C_\alpha$.

Friction limits the *total* force vector in the contact patch, so braking or driving reduces the lateral force available:

$$
F_x^2+F_y^2\le(\mu F_z)^2
$$

## State-space model

Insert (2) into (3) and the result into (1). For the lateral equation:

$$
m\dot v_y=C_f\Big(\delta-\frac{v_y+l_fr}{v_x}\Big)-C_r\,\frac{v_y-l_rr}{v_x}-mv_xr
$$

Collect the terms in $v_y$, $r$ and $\delta$, then divide by $m$:

$$
\dot v_y=-\frac{C_f+C_r}{mv_x}\,v_y-\Big(\frac{l_fC_f-l_rC_r}{mv_x}+v_x\Big)r+\frac{C_f}{m}\,\delta
$$

The yaw equation works the same way:

$$
I_z\dot r=l_fC_f\Big(\delta-\frac{v_y+l_fr}{v_x}\Big)+l_rC_r\,\frac{v_y-l_rr}{v_x}
$$

$$
\dot r=-\frac{l_fC_f-l_rC_r}{I_zv_x}\,v_y-\frac{l_f^2C_f+l_r^2C_r}{I_zv_x}\,r+\frac{l_fC_f}{I_z}\,\delta
$$

In matrix form:

$$
\boxed{\ 
\begin{bmatrix}\dot v_y\\\dot r\end{bmatrix}=
\begin{bmatrix}
-\dfrac{C_f+C_r}{mv_x} & -\dfrac{l_fC_f-l_rC_r}{mv_x}-v_x\\[2ex]
-\dfrac{l_fC_f-l_rC_r}{I_zv_x} & -\dfrac{l_f^2C_f+l_r^2C_r}{I_zv_x}
\end{bmatrix}
\begin{bmatrix}v_y\\r\end{bmatrix}+
\begin{bmatrix}\dfrac{C_f}{m}\\[2ex]\dfrac{l_fC_f}{I_z}\end{bmatrix}\delta\ }
$$

### The low-speed limit

As $v_x\to0$, the entries proportional to $1/v_x$ grow without bound. The slip angles then decay almost instantly, so the car stays close to the state where both are zero:

$$
\alpha_r=0\Rightarrow v_y=l_rr,\qquad
\alpha_f=0\Rightarrow\delta=\frac{v_y+l_fr}{v_x}=\frac{Lr}{v_x}
$$

The second result is $r=v_x\delta/L$, the kinematic model for small angles. The two models agree at low speed, but the state-space model becomes numerically stiff there.

::: warning Simulating starts and stops
Switch to the kinematic model below a small speed threshold. An explicit integrator applied to the state-space model becomes unstable when $v_x$ approaches zero.
:::

## Understeer and oversteer

### Steady-state cornering

In a steady turn of radius $R$, $\dot v_y=\dot r=0$, $r=v_x/R$ and $a_y=v_x^2/R$. Equations (1) become two static balances:

$$
F_{yf}+F_{yr}=ma_y,\qquad l_fF_{yf}=l_rF_{yr}
$$

Solving them with $L=l_f+l_r$ gives the force on each axle, and (3) gives the slip angles:

$$
\begin{aligned}
F_{yf}&=\frac{l_r}{L}ma_y, & \alpha_f&=\frac{ml_r}{LC_f}\,a_y\\
F_{yr}&=\frac{l_f}{L}ma_y, & \alpha_r&=\frac{ml_f}{LC_r}\,a_y
\end{aligned}
\tag{5}
$$

Subtracting the two slip angles in (2) cancels $v_y$:

$$
\alpha_f-\alpha_r=\delta-\frac{(l_f+l_r)r}{v_x}=\delta-\frac LR
$$

Combining this with (5) gives the steering angle required for the turn:

$$
\boxed{\ \delta=\frac LR+K_{us}a_y,\qquad
K_{us}=\frac mL\Big(\frac{l_r}{C_f}-\frac{l_f}{C_r}\Big)\ }
$$

The first term is the kinematic angle. The second is the correction for the difference in slip between the front and rear.

### Yaw-rate gain and stability

Substituting $1/R=r/v_x$ and $a_y=v_xr$ gives the steady-state response to steering:

$$
\frac r\delta=\frac{v_x}{L+K_{us}v_x^2}
$$

If $K_{us}<0$, the denominator reaches zero at a critical speed. To show that this is also the stability limit, use the fact that a second-order system $\dot{\mathbf x}=A\mathbf x$ is stable exactly when $\operatorname{tr}A<0$ and $\det A>0$. The trace of the state matrix is always negative. With $\Gamma=l_fC_f-l_rC_r$, the determinant is

$$
\det A=\frac{(C_f+C_r)(l_f^2C_f+l_r^2C_r)-\Gamma^2}{mI_zv_x^2}-\frac{\Gamma}{I_z}
$$

Expanding the first numerator leaves $C_fC_r(l_f+l_r)^2=C_fC_rL^2$. The definition of $K_{us}$ gives $\Gamma=-K_{us}LC_fC_r/m$. Therefore

$$
\det A=\frac{C_fC_rL}{mI_zv_x^2}\big(L+K_{us}v_x^2\big)
$$

The car is stable if and only if $L+K_{us}v_x^2>0$.

| Condition | Behavior | Consequence |
| --- | --- | --- |
| $K_{us}>0$ | Understeer | Stable at every speed. More steering is needed as speed rises. The yaw-rate gain peaks at $v_{ch}=\sqrt{L/K_{us}}$ |
| $K_{us}=0$ | Neutral steer | The steering angle does not depend on speed |
| $K_{us}<0$ | Oversteer | Unstable without feedback above $v_{cr}=\sqrt{-L/K_{us}}$ |

## Longitudinal dynamics

Consider a car climbing a slope of angle $\theta$. The forces along the road are the tire force $F_x$, drag, rolling resistance proportional to the normal load $mg\cos\theta$, and the gravity component $mg\sin\theta$. Dropping the coupling term $v_yr$:

$$
m\dot v_x=F_x-\tfrac12\rho C_dAv_x^2-C_{rr}mg\cos\theta-mg\sin\theta
$$

The motor also has to spin up the drivetrain. With total wheel torque $T_w$, wheel radius $r_w$, and rotating inertia $J$ referred to the wheel, the wheel balance is $J\dot\omega_w=T_w-r_wF_x$. Rolling without longitudinal slip gives $\omega_w=v_x/r_w$, so

$$
F_x=\frac{T_w}{r_w}-\frac{J}{r_w^2}\dot v_x
$$

Substituting this moves the inertia to the left-hand side:

$$
\boxed{\ \Big(m+\frac{J}{r_w^2}\Big)\dot v_x=\frac{T_w}{r_w}-\tfrac12\rho C_dAv_x^2-C_{rr}mg\cos\theta-mg\sin\theta\ }
$$

The motor's rotor inertia is multiplied by the gear ratio squared when referred to the wheel, so on a small geared car $J/r_w^2$ can be a noticeable part of the effective mass. Drag is usually much smaller than rolling resistance and drivetrain loss at these speeds.

## Measuring the parameters

**CG position.** Weigh each axle on level ground. Taking moments about the front axle, $m_rgL=mgl_f$, and likewise about the rear:

$$
l_f=\frac{m_r}{m}L,\qquad l_r=\frac{m_f}{m}L
$$

**Yaw inertia.** Hang the car from two vertical strings of length $h$, a distance $d$ apart and symmetric about the CG. Rotating it by a small angle $\varphi$ moves each lower end sideways by $\varphi d/2$. Each string carries $mg/2$, so it pulls back with a horizontal force $\frac{mg}{2}\cdot\frac{\varphi d}{2h}$ acting at a lever arm $d/2$. The two strings together give

$$
I_z\ddot\varphi=-\frac{mgd^2}{4h}\varphi
\quad\Longrightarrow\quad
I_z=\frac{mgd^2T^2}{16\pi^2h}
$$

where $T$ is the measured oscillation period.

**Cornering stiffness.** An IMU at the CG measures $a_y=\dot v_y+v_xr$ directly. Equations (1) and (3) are then linear in the unknowns:

$$
\begin{bmatrix}ma_y\\I_z\dot r\end{bmatrix}=
\begin{bmatrix}\alpha_f&\alpha_r\\l_f\alpha_f&-l_r\alpha_r\end{bmatrix}
\begin{bmatrix}C_f\\C_r\end{bmatrix}
$$

Stack the samples from several speeds and solve by least squares. Keep the maneuvers gentle enough to stay in the linear tire range. This needs an estimate of $v_y$, which is hard to obtain on a small car. A steady-state alternative is to drive circles at several speeds and fit $\delta-L/R$ against $a_y$. The slope is $K_{us}$, which fixes one combination of $C_f$ and $C_r$ but not both.

**Steering delay and offset.** Record a step response for the delay. Drive straight and average the command for the offset.

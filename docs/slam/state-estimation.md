# Odometry and State Estimation

Control and SLAM both need a continuous pose estimate with low delay. A common design predicts at a high rate from wheel encoders and an IMU, then corrects at a lower rate with lidar or camera measurements.

## Ackermann odometry

### Distance and heading from the wheels

The rear wheels are at $(0,\pm W_r/2)$ in body axes, where $W_r$ is the rear track width. Rigid-body motion gives their forward speeds, and integrating over one sample gives their distances:

$$
\Delta s_L=\Delta s-\tfrac{W_r}2\Delta\psi,\qquad
\Delta s_R=\Delta s+\tfrac{W_r}2\Delta\psi
$$

Adding and subtracting the two equations gives

$$
\boxed{\ \Delta s=\frac{\Delta s_L+\Delta s_R}{2},\qquad
\Delta\psi=\frac{\Delta s_R-\Delta s_L}{W_r}\ }
$$

The heading increment has two other sources. The [bicycle model](../modeling/kinematics#bicycle-model) gives $\Delta\psi=\Delta s\tan\delta/L$, and a gyroscope measures the yaw rate directly:

| Source | Heading increment | Main errors |
| --- | --- | --- |
| Rear wheel difference | $(\Delta s_R-\Delta s_L)/W_r$ | Wheel slip, unequal wheel radii |
| Steering angle | $\Delta s\tan\delta/L$ | Servo offset, backlash, tire slip |
| Gyroscope | $(\omega_z-b_g)\Delta t$ | Bias drift |

The wheel-difference method is sensitive because $W_r$ is small. An error of $1$ mm between the two wheels with $W_r=0.2$ m already gives a heading error of $0.29°$.

### Position update

If the curvature is constant during the sample, the car follows an arc. The [exact arc solution](../modeling/kinematics#exact-solution-over-one-step) shows that its chord points along the average heading, and that chord and arc length differ only by a factor $1-\Delta\psi^2/24+\cdots$. Neglecting that factor:

$$
\begin{aligned}
x_{k+1}&=x_k+\Delta s\cos(\psi_k+\tfrac{\Delta\psi}{2})\\
y_{k+1}&=y_k+\Delta s\sin(\psi_k+\tfrac{\Delta\psi}{2})\\
\psi_{k+1}&=\psi_k+\Delta\psi
\end{aligned}
$$

### How fast odometry drifts

Consider driving straight at speed $v$ with a small heading error $\tilde\psi(t)$. The lateral position error grows as $\dot{\tilde y}=v\tilde\psi$.

**Constant gyro bias.** An uncorrected bias $b$ gives $\tilde\psi=bt$, and integrating again gives

$$
\tilde y=\tfrac12vbt^2
$$

**White gyro noise.** Noise with density $N$ (rad/s/√Hz) makes $\tilde\psi$ a random walk with variance $N^2t$. A noise impulse at time $\tau$ shifts the heading for the remaining time $t-\tau$, so its effect on $y$ is weighted by $v(t-\tau)$:

$$
\sigma_y^2=\int_0^tN^2v^2(t-\tau)^2\,d\tau=\tfrac13N^2v^2t^3
$$

Bias error grows with $t^2$ and noise error with $t^{3/2}$. Heading errors dominate over long distances, which is why the gyro bias is worth estimating and why some absolute reference is eventually needed.

## From Bayes' rule to the Kalman filter

The goal is the distribution of the state $\mathbf x_k$ given all measurements up to step $k$. Assume that the state is Markov and that each measurement depends only on the current state. Bayesian filtering then alternates between two steps:

$$
\begin{aligned}
\text{predict:}\quad p(\mathbf x_k\mid\mathbf z_{1:k-1})&=\int p(\mathbf x_k\mid\mathbf x_{k-1},\mathbf u_k)\,p(\mathbf x_{k-1}\mid\mathbf z_{1:k-1})\,d\mathbf x_{k-1}\\
\text{update:}\quad p(\mathbf x_k\mid\mathbf z_{1:k})&\propto p(\mathbf z_k\mid\mathbf x_k)\,p(\mathbf x_k\mid\mathbf z_{1:k-1})
\end{aligned}
$$

For linear models with Gaussian noise, both results stay Gaussian, and only a mean and a covariance need to be tracked. That is the Kalman filter. The extended Kalman filter (EKF) applies it to nonlinear models by linearizing them around the current estimate.

### Prediction

Let the motion model be $\mathbf x_k=f(\mathbf x_{k-1},\mathbf u_k+\mathbf w_k)$ with input noise $\mathbf w_k\sim\mathcal N(0,Q_u)$. The mean is propagated through $f$. For the covariance, expand to first order in the error $\boldsymbol\epsilon=\mathbf x-\hat{\mathbf x}$:

$$
\boldsymbol\epsilon_k^-\approx F_k\boldsymbol\epsilon_{k-1}+G_k\mathbf w_k,\qquad
F_k=\frac{\partial f}{\partial\mathbf x},\quad G_k=\frac{\partial f}{\partial\mathbf u}
$$

The noise is independent of the previous error, so the cross terms vanish in $P_k^-=\mathbb E[\boldsymbol\epsilon_k^-\boldsymbol\epsilon_k^{-\top}]$:

$$
\boxed{\ \hat{\mathbf x}_k^-=f(\hat{\mathbf x}_{k-1},\mathbf u_k),\qquad
P_k^-=F_kP_{k-1}F_k^\top+G_kQ_uG_k^\top\ }
$$

**Jacobians for the car.** With $\mathbf x=[x,y,\psi]^\top$, $\mathbf u=[v,\delta]^\top$ and one Euler step,

$$
f=\begin{bmatrix}x+v\cos\psi\,\Delta t\\y+v\sin\psi\,\Delta t\\\psi+\frac vL\tan\delta\,\Delta t\end{bmatrix}
$$

Differentiating each row, with $\frac{d}{d\delta}\tan\delta=1/\cos^2\delta$, gives

$$
F=\begin{bmatrix}1&0&-v\sin\psi\,\Delta t\\0&1&v\cos\psi\,\Delta t\\0&0&1\end{bmatrix},\qquad
G=\begin{bmatrix}\cos\psi\,\Delta t&0\\\sin\psi\,\Delta t&0\\\frac{\tan\delta}{L}\Delta t&\frac{v}{L\cos^2\delta}\Delta t\end{bmatrix}
$$

The third column of $F$ couples heading error into position error, perpendicular to the direction of travel. This is the same mechanism as in the drift analysis above.

### Update

A measurement $\mathbf z_k=h(\mathbf x_k)+\mathbf n_k$ has noise $\mathbf n_k\sim\mathcal N(0,R)$ and Jacobian $H=\partial h/\partial\mathbf x$. Correct the prediction with a gain $K$ applied to the *innovation*, the difference between the actual and the expected measurement:

$$
\hat{\mathbf x}=\hat{\mathbf x}^-+K\big(\mathbf z-h(\hat{\mathbf x}^-)\big)
$$

Since $\mathbf z-h(\hat{\mathbf x}^-)\approx H\boldsymbol\epsilon^-+\mathbf n$, the error after the update is $\boldsymbol\epsilon=(I-KH)\boldsymbol\epsilon^--K\mathbf n$. For *any* gain, its covariance is

$$
P=(I-KH)P^-(I-KH)^\top+KRK^\top
\tag{1}
$$

Choose $K$ to minimize the total variance $\operatorname{tr}P$. With $S=HP^-H^\top+R$, the covariance of the innovation, expanding (1) gives

$$
\operatorname{tr}P=\operatorname{tr}P^--2\operatorname{tr}(KHP^-)+\operatorname{tr}(KSK^\top)
$$

$$
\frac{\partial\operatorname{tr}P}{\partial K}=-2P^-H^\top+2KS=0
\quad\Longrightarrow\quad
\boxed{\ K=P^-H^\top(HP^-H^\top+R)^{-1}\ }
$$

Substituting this gain into (1), the terms combine to the short form

$$
\boxed{\ P=(I-KH)P^-\ }
$$

In one dimension with $H=1$, the gain is $K=P^-/(P^-+R)$. It is close to 1 when the prediction is uncertain and close to 0 when the measurement is.

::: tip Numerical stability
The short form holds only for the optimal gain, and rounding errors can make $P$ asymmetric. Equation (1), called the Joseph form, keeps $P$ symmetric and positive semidefinite for any gain.
:::

### Example: range and bearing to a landmark

Let a landmark be at a known position $(m_x,m_y)$, with $d_x=m_x-x$, $d_y=m_y-y$ and $q=d_x^2+d_y^2$. The sensor measures

$$
h(\mathbf x)=\begin{bmatrix}\sqrt q\\\operatorname{atan2}(d_y,d_x)-\psi\end{bmatrix}
$$

Moving the car by $+x$ reduces $d_x$, which explains the signs in the Jacobian:

$$
H=\begin{bmatrix}-\dfrac{d_x}{\sqrt q}&-\dfrac{d_y}{\sqrt q}&0\\[2ex]\dfrac{d_y}{q}&-\dfrac{d_x}{q}&-1\end{bmatrix}
$$

## Estimating the gyro bias

Add the bias to the state and let the gyro drive the heading. For the heading part $[\psi,b_g]^\top$,

$$
\begin{bmatrix}\psi_{k+1}\\b_{k+1}\end{bmatrix}=
\underbrace{\begin{bmatrix}1&-\Delta t\\0&1\end{bmatrix}}_{F}
\begin{bmatrix}\psi_k\\b_k\end{bmatrix}+\begin{bmatrix}\Delta t\\0\end{bmatrix}\omega_{z,k}
$$

A state can be estimated only if it is *observable*. With heading measurements, $H=[1\ \ 0]$, and the observability matrix is

$$
\begin{bmatrix}H\\HF\end{bmatrix}=\begin{bmatrix}1&0\\1&-\Delta t\end{bmatrix}
$$

It has rank 2, so two heading measurements at different times determine both heading and bias. Without heading measurements, the bias cannot be separated from real rotation while driving.

When the car is known to be stationary, the true yaw rate is zero and the gyro reads $\omega_z=b_g+n$. That measures the bias directly, so every stop can be used to correct it.

## Implementation notes

- **Wrap angles.** Normalize every angle difference in the innovation to $(-\pi,\pi]$. Otherwise a jump from $179°$ to $-179°$ appears as an error of $358°$.
- **Use sensor timestamps**, not message arrival times. At $2$ m/s, a delay of $50$ ms causes a position error of $0.1$ m.
- **Reject outliers.** If the model is correct, $\boldsymbol\nu^\top S^{-1}\boldsymbol\nu$, with innovation $\boldsymbol\nu$, follows a $\chi^2$ distribution whose degrees of freedom equal the measurement dimension. Reject measurements above the 95% or 99% threshold.
- **Calibrate the extrinsics.** A wrong sensor mounting pose causes errors that depend on motion. Changing the covariances cannot fix them.

# Notation

All pages use the conventions below. When comparing with other sources, check the signs first. Slip angle and cross-track error are the most likely to differ.

## Conventions

- Body frame: $x$ forward, $y$ left, $z$ up.
- Angles are positive counterclockwise, so $\delta>0$ and $r>0$ in a left turn.
- SI units: m, rad, s, N.
- Bold lowercase letters are vectors and uppercase letters are matrices. A dot is a time derivative, and a prime is a derivative with respect to distance unless stated otherwise.

## Vehicle

| Symbol | Meaning | Unit |
| --- | --- | --- |
| $x, y, \psi$ | Position and heading in the world frame | m, rad |
| $v$ | Speed of the rear-axle center | m/s |
| $v_c, \beta$ | Speed and sideslip angle of the CG | m/s, rad |
| $v_x, v_y$ | Longitudinal and lateral CG velocity in the body frame | m/s |
| $r=\dot\psi$ | Yaw rate | rad/s |
| $\delta$ | Steering angle of the equivalent front wheel | rad |
| $L=l_f+l_r$ | Wheelbase, with distances $l_f, l_r$ from the CG to the front and rear axles | m |
| $W, W_r$ | Track width, approximately the distance between the front kingpins, and rear track width | m |
| $m, I_z$ | Mass and yaw moment of inertia | kg, kg·m² |
| $C_f, C_r$ | Cornering stiffness of the whole front and rear **axle**, positive | N/rad |
| $\alpha_f, \alpha_r$ | Front and rear slip angles | rad |
| $\Gamma=l_fC_f-l_rC_r$ | Balance between the front and rear tires | N·m/rad |
| $\Theta=l_f^2C_f+l_r^2C_r$ | Damping of the rotation by the tires, times $v_x$ | N·m²/rad |
| $K_{us}$ | Understeer gradient | rad·s²/m |
| $\rho, C_d, C_{rr}$ | Air density, drag coefficient, rolling resistance coefficient | kg/m³, –, – |
| $\kappa$ | Curvature, positive for a left turn | 1/m |
| $R=1/\kappa$ | Turning radius, positive for a left turn | m |

## Linear systems

| Symbol | Meaning |
| --- | --- |
| $\mathbf x, \mathbf u$ | State and input |
| $A, B$ | Continuous-time state-space matrices |
| $A_d, B_d$ | Discrete-time state-space matrices for a step $\Delta t$ |
| $\lambda=\sigma\pm j\omega$ | Eigenvalue, with its real and imaginary parts |
| $\zeta, \omega_n$ | Damping ratio and natural frequency |

## Control

| Symbol | Meaning |
| --- | --- |
| $u$ | Motor command between $-1$ and $1$ |
| $K_m, T$ | Gain and time constant of the motor with the car |
| $e_v, I$ | Speed error and integral term |
| $K_p, K_i, K_d, k_{aw}$ | Proportional, integral, derivative and anti-windup gains |
| $l_d$ | Lookahead distance |
| $\tau$ | Time constant of the steering servo |
| $k, k_s$ | Stanley gain and softening constant |
| $Q, R$ | Prices of the state and the input in the cost |
| $V, P$ | Cost-to-go and its matrix, $V=\mathbf x^\top P\mathbf x$ |
| $N$ | Horizon, the number of predicted steps |
| $X, U$ | All predicted states and all planned inputs, stacked |

## Planning

| Symbol | Meaning |
| --- | --- |
| $\rho=R_{min}$ | Smallest turning radius |
| $\ell$ | Length of the straight piece of a path, or length of the car |
| $\sigma$ | Change of the curvature per meter |
| $g, h, f=g+h$ | Cost so far, estimate of the rest, and their sum |
| $s, d$ | Distance along the reference line and offset to its left |
| $\Delta\psi$ | Heading of the car relative to the reference line |
| $\kappa_r$ | Curvature of the reference line |
| $w, a_f$ | Width of the car, and distance from the rear axle to the front bumper |

## Probability and least squares

| Symbol | Meaning |
| --- | --- |
| $\sigma, \sigma^2$ | Standard deviation and variance |
| $P, \Sigma$ | Covariance matrix of an estimate, and of a measurement |
| $\Omega=\Sigma^{-1}$ | Information matrix, the weight of a measurement |
| $\mathbf r, J$ | Residuals and their derivatives with respect to the unknowns |
| $H=J^\top\Omega J, \mathbf g=J^\top\Omega\mathbf r$ | Matrix and gradient of a Gauss–Newton step |
| $\rho(s), w$ | Robust kernel for the squared error $s$, and the weight that follows from it |

## Localization and SLAM

| Symbol | Meaning |
| --- | --- |
| $\Delta s, \Delta\psi$ | Distance and change of heading in one step |
| $\omega_z, b$ | Turning rate measured by the gyro, and its bias |
| $N$ | Noise of the gyro, in rad/$\sqrt{\text s}$ |
| $\hat{\mathbf x}, \hat{\mathbf x}^-$ | Estimate after and before the measurement |
| $f, F, G$ | Motion model and its derivatives with respect to the state and the input |
| $h, H$ | Measurement model and its derivative with respect to the state |
| $Q_u, R$ | Covariance of the input and of the measurement |
| $\boldsymbol\nu, S$ | Innovation and its covariance |
| $K$ | Kalman gain |
| $R, \mathbf t$ | Rotation and shift between two scans |
| $l=\log\frac{p}{1-p}$ | Log-odds of a map cell |
| $w^{(i)}, N_{eff}$ | Weight of a particle, and effective number of particles |

## Tracking errors

| Symbol | Meaning | Positive when |
| --- | --- | --- |
| $e$ | Stanley cross-track error at the front axle | The path is left of the car |
| $\psi_e=\psi_{ref}-\psi$ | Stanley heading error | The path points left of the car |
| $e_1$ | LQR lateral error at the CG | The car is left of the path |
| $e_2=\psi-\psi_{ref}$ | LQR heading error | The car points left of the path |

## Symbols with several meanings

Some letters are standard in more than one field. Their meaning depends on the page.

| Symbol | Meanings |
| --- | --- |
| $A, B$ | State-space matrices, frontal area ($A$), constant of the Magic Formula ($B$) |
| $R$ | Turning radius, rotation matrix, LQR input weight, covariance of the measurement |
| $K$ | LQR feedback gain, Kalman gain |
| $P$ | Center of the rear axle, Riccati solution, state covariance |
| $H$ | Hamiltonian, QP Hessian, measurement Jacobian, Gauss–Newton matrix |
| $f, g, h$ | Costs in A\*, motion model ($f$), gradient ($\mathbf g$), measurement model ($h$) |
| $b$ | Bias of the gyro, position of a beacon ($\mathbf b$) |
| $c$ | Offset of a line, threshold of a robust kernel, cosine sum in scan matching |
| $m$ | Mass, slope of a line, map cell, position of a landmark |
| $J$ | Matrix of derivatives, total cost of LQR and MPC |
| $\omega$ | Yaw rate, oscillation frequency |
| $\lambda$ | Eigenvalue, fraction of the tire contact patch that slides, multiplier in Pontryagin's principle |
| $\rho$ | Air density, smallest turning radius, robust kernel |
| $\sigma$ | Real part of an eigenvalue, change of the curvature per meter, standard deviation |
| $w$ | Width of the car, weight in a cost, weight of a particle or a measurement |
| $\alpha$ | Goal-point angle in Pure Pursuit, tire slip angle |
| $s$ | Distance along a path, Laplace variable, amount by which a soft constraint is exceeded, squared error, sine sum in scan matching |
| $u$ | Forward velocity of $P$ in the velocity formula, motor command, input in general |
| $V$ | Velocity vector, cost-to-go |
| $T$ | Time constant of the motor, period of an oscillation, duration of a lane change, driving time, averaging time, transformation matrix |
| $N$ | Gear ratio, MPC horizon, gyro noise, number of particles |
| $k$ | Step number, Stanley gain |

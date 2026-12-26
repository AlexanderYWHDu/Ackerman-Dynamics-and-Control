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
| $K_{us}$ | Understeer gradient | rad·s²/m |
| $\kappa$ | Curvature, positive for a left turn | 1/m |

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
| $R$ | Turning radius, rotation matrix, LQR input weight, measurement noise covariance |
| $K$ | LQR feedback gain, Kalman gain |
| $P$ | Riccati solution, state covariance |
| $H$ | Hamiltonian, QP Hessian, measurement Jacobian, Gauss–Newton matrix |
| $\alpha$ | Goal-point angle in Pure Pursuit, tire slip angle |
| $s$ | Distance along a path, Laplace variable |

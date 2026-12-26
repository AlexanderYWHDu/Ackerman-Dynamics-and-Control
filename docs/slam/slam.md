# SLAM

SLAM estimates the car's trajectory and a map of the environment at the same time. [Odometry drifts without bound](./state-estimation#how-fast-odometry-drifts). Recognizing a place visited earlier, called a *loop closure*, provides the constraint that removes the accumulated error.

## SLAM as least squares

Let $X=\{\mathbf x_i\}$ be the unknown poses and $Z=\{\mathbf z_k\}$ the measurements. If the measurement noises are independent, Bayes' rule gives

$$
p(X\mid Z)\propto p(\mathbf x_0)\prod_kp(\mathbf z_k\mid X)
$$

Assume Gaussian noise, $\mathbf z_k=h_k(X)+\mathbf n_k$ with $\mathbf n_k\sim\mathcal N(0,\Sigma_k)$. Each factor is then proportional to $\exp(-\tfrac12\mathbf r_k^\top\Sigma_k^{-1}\mathbf r_k)$ with residual $\mathbf r_k=h_k(X)-\mathbf z_k$. Taking the negative logarithm turns the product into a sum, and the most probable trajectory becomes a least-squares solution:

$$
\boxed{\ X^*=\arg\max_Xp(X\mid Z)=\arg\min_X\sum_k\mathbf r_k(X)^\top\Omega_k\,\mathbf r_k(X),\qquad \Omega_k=\Sigma_k^{-1}\ }
$$

The prior $p(\mathbf x_0)$ enters as one more residual that fixes the first pose. A typical system divides the work as follows:

1. **Front end:** estimates the relative motion between nearby frames by scan or feature matching.
2. **Loop detection:** finds matches between the current observation and earlier parts of the map.
3. **Back end:** solves the least-squares problem over the whole trajectory.
4. **Mapping:** builds the map from the optimized poses.

## Lidar scan matching

### Point-to-point ICP

Given matched points $\mathbf p_i$ (new scan) and $\mathbf q_i$ (reference), find the rotation $R$ and translation $\mathbf t$ that minimize

$$
E(R,\mathbf t)=\sum_{i=1}^n\|R\mathbf p_i+\mathbf t-\mathbf q_i\|^2
$$

**Translation.** Setting $\partial E/\partial\mathbf t=0$ gives

$$
\mathbf t=\bar{\mathbf q}-R\bar{\mathbf p}
$$

where the bars denote centroids. The best translation aligns the centroids.

**Rotation.** Substitute this and use centered points $\mathbf p_i'=\mathbf p_i-\bar{\mathbf p}$ and $\mathbf q_i'=\mathbf q_i-\bar{\mathbf q}$. Rotation preserves length, so

$$
E=\sum_i\big(\|\mathbf p_i'\|^2+\|\mathbf q_i'\|^2\big)-2\sum_i\mathbf q_i'^\top R\mathbf p_i'
$$

Only the last sum depends on $R$, and it must be maximized. In 2D, write $R$ in terms of the angle $\theta$:

$$
\sum_i\mathbf q_i'^\top R\mathbf p_i'=c\cos\theta+s\sin\theta,\qquad
c=\sum_i\mathbf p_i'\cdot\mathbf q_i',\quad
s=\sum_i(p'_{ix}q'_{iy}-p'_{iy}q'_{ix})
$$

This equals $\sqrt{c^2+s^2}\,\cos(\theta-\operatorname{atan2}(s,c))$, so the maximum is at

$$
\boxed{\ \theta=\operatorname{atan2}(s,c)\ }
$$

In 3D the same trace is maximized with a singular value decomposition: with $\sum_i\mathbf p_i'\mathbf q_i'^\top=U\Sigma V^\top$, the solution is $R=V\operatorname{diag}(1,1,\det(VU^\top))\,U^\top$.

**Iteration.** The true matches are unknown. ICP pairs each point with its nearest neighbor, solves for $(R,\mathbf t)$, moves the scan and repeats. Neither step can increase the error, so the algorithm converges, but only to a *local* minimum. It needs a good starting point, which odometry provides.

### Why corridors are difficult

Point-to-line ICP measures distance along the surface normal $\mathbf n_i$ only: $r_i=\mathbf n_i^\top(R\mathbf p_i+\mathbf t-\mathbf q_i)$. For a small correction $(t_x,t_y,\theta)$, the derivative of $R\mathbf p$ with respect to $\theta$ is $(-p_y,p_x)$, so one residual has the Jacobian

$$
J_i=\big[\,n_{ix}\ \ n_{iy}\ \ (p_{ix}n_{iy}-p_{iy}n_{ix})\,\big]
$$

The matrix $\mathcal I=\sum_iJ_i^\top J_i$ measures how much information the scan provides. In a straight corridor along $x$, every normal is $(0,\pm1)$, so the first column of every $J_i$ is zero. Then

$$
\mathcal I\,[1,0,0]^\top=\mathbf 0
$$

Sliding along the corridor does not change any residual. No matching algorithm can recover this motion from the walls alone. A very small eigenvalue of $\mathcal I$ detects the problem, and its eigenvector gives the direction in which to rely on odometry instead.

## Occupancy grid mapping

With known poses, each cell $m$ is estimated independently as occupied or free. Apply Bayes' rule to the newest measurement:

$$
p(m\mid z_{1:t})=\frac{p(z_t\mid m)\,p(m\mid z_{1:t-1})}{p(z_t\mid z_{1:t-1})},\qquad
p(z_t\mid m)=\frac{p(m\mid z_t)\,p(z_t)}{p(m)}
$$

The normalizing terms are difficult to compute. Dividing by the same expression for the free state $\bar m$ cancels them:

$$
\frac{p(m\mid z_{1:t})}{p(\bar m\mid z_{1:t})}=
\frac{p(m\mid z_t)}{p(\bar m\mid z_t)}\cdot
\frac{p(m\mid z_{1:t-1})}{p(\bar m\mid z_{1:t-1})}\cdot
\frac{p(\bar m)}{p(m)}
$$

Taking the logarithm, with log-odds $l=\log\frac{p}{1-p}$, turns the product into a sum:

$$
\boxed{\ l_t=l_{t-1}+\log\frac{p(m\mid z_t)}{1-p(m\mid z_t)}-l_0\ }
$$

For a prior of $0.5$, $l_0=0$. Cells crossed by a beam receive a negative increment, and the cell at its end receives a positive one. The probability is recovered with $p=1/(1+e^{-l})$.

Example: with $p(m\mid z_t)=0.7$ for a hit, each hit adds $0.85$. After three hits, $l=2.54$ and $p=0.93$. Limiting $|l|$ to a maximum value lets the map adapt when an object moves.

## Pose graph optimization

### Residual

The nodes are poses $T_i=(R_i,\mathbf t_i,\theta_i)$. An edge stores a measured relative pose $\tilde T_{ij}$. The predicted relative pose is $T_i^{-1}T_j$, so the mismatch is $\tilde T_{ij}^{-1}T_i^{-1}T_j$, which is the identity for a perfect fit. In 2D its components are

$$
\mathbf r_{ij}=\begin{bmatrix}
\tilde R_{ij}^\top\big(R_i^\top(\mathbf t_j-\mathbf t_i)-\tilde{\mathbf t}_{ij}\big)\\
\operatorname{wrap}(\theta_j-\theta_i-\tilde\theta_{ij})
\end{bmatrix}
$$

General solvers use the matrix logarithm $\log(\cdot)^\vee$ of the mismatch instead. For small residuals, the two agree to first order. The optimization problem is

$$
\min_{\{T_i\}}\sum_{(i,j)}\mathbf r_{ij}^\top\Omega_{ij}\,\mathbf r_{ij}
$$

### Gauss–Newton solution

Linearize every residual around the current estimate, $\mathbf r(X+\Delta)\approx\mathbf r+J\Delta$. The cost becomes a quadratic function of $\Delta$:

$$
\sum(\mathbf r+J\Delta)^\top\Omega(\mathbf r+J\Delta)=\text{const}+2\mathbf b^\top\Delta+\Delta^\top H\Delta
$$

$$
H=\sum J^\top\Omega J,\qquad \mathbf b=\sum J^\top\Omega\,\mathbf r
$$

Setting the gradient to zero gives one linear system per iteration:

$$
\boxed{\ H\Delta=-\mathbf b\ }
$$

For the 2D residual, the Jacobian blocks are

$$
\frac{\partial\mathbf r_{ij}}{\partial(\mathbf t_i,\theta_i)}=\begin{bmatrix}-\tilde R_{ij}^\top R_i^\top&\tilde R_{ij}^\top\frac{\partial R_i^\top}{\partial\theta_i}(\mathbf t_j-\mathbf t_i)\\\mathbf 0&-1\end{bmatrix},\qquad
\frac{\partial\mathbf r_{ij}}{\partial(\mathbf t_j,\theta_j)}=\begin{bmatrix}\tilde R_{ij}^\top R_i^\top&\mathbf 0\\\mathbf 0&1\end{bmatrix}
$$

An edge involves only two poses, so $H$ is sparse. This is what makes graphs with thousands of poses solvable in real time. g2o, GTSAM and Ceres all exploit it.

### Why one pose must be fixed

Move the whole graph by any rigid transform $T_g$. Then

$$
(T_gT_i)^{-1}(T_gT_j)=T_i^{-1}T_g^{-1}T_gT_j=T_i^{-1}T_j
$$

No residual changes, so relative measurements cannot determine the absolute pose. In 2D this leaves three free directions, and $H$ is singular. Fixing one pose, or adding a prior on it, removes them.

### What a loop closure does

A one-dimensional example shows the effect. A car makes $n$ odometry steps, each with variance $\sigma_o^2$. A loop closure with variance $\sigma_l^2$ then shows that the total distance is off by $\epsilon$. Let $d_i$ be the correction of step $i$:

$$
\min_{d}\ \sum_{i=1}^n\frac{d_i^2}{\sigma_o^2}+\frac{(\epsilon-\sum_id_i)^2}{\sigma_l^2}
$$

Setting the derivative with respect to $d_i$ to zero gives $d_i/\sigma_o^2=(\epsilon-\sum_jd_j)/\sigma_l^2$. The right side is the same for all $i$, so all corrections are equal:

$$
d_i=\frac{\sigma_o^2}{n\sigma_o^2+\sigma_l^2}\,\epsilon
$$

An accurate loop closure removes almost all of the error and spreads the correction evenly along the loop. It does not put a jump at the last pose.

### Wrong loop closures

Least squares gives a large residual a very large influence, so a single false match can bend the whole map. A robust kernel $\rho$ limits this. Minimizing $\sum\rho(s)$ with $s=\mathbf r^\top\Omega\,\mathbf r$ gives the gradient

$$
\nabla=\sum\rho'(s)\cdot2J^\top\Omega\,\mathbf r
$$

This is the ordinary least-squares gradient with each edge weighted by $w=\rho'(s)$. The solver therefore repeats Gauss–Newton with updated weights. For the Huber kernel with threshold $c$,

$$
w=\begin{cases}1&\sqrt s\le c\\ c/\sqrt s&\sqrt s>c\end{cases}
$$

so the pull of an outlier stops growing beyond $c$.

## Localization in an existing map

Once a map exists, daily operation only needs localization. AMCL uses a particle filter, which represents the pose distribution by weighted samples $\{\mathbf x^{(i)},w^{(i)}\}$.

**Weights.** Particles are drawn from the motion model $p(\mathbf x_t\mid\mathbf x_{t-1},\mathbf u_t)$, not from the desired posterior. Importance sampling corrects for this with the ratio of the two:

$$
w^{(i)}\propto\frac{p(\mathbf z_t\mid\mathbf x_t^{(i)})\,p(\mathbf x_t^{(i)}\mid\mathbf x_{t-1}^{(i)},\mathbf u_t)}{p(\mathbf x_t^{(i)}\mid\mathbf x_{t-1}^{(i)},\mathbf u_t)}=p(\mathbf z_t\mid\mathbf x_t^{(i)})
$$

The motion model cancels. Each particle is weighted by how well the scan fits the map from its pose, multiplied by its previous weight if no resampling took place.

**Resampling.** After a few updates, most weights approach zero. The effective number of particles is

$$
N_{eff}=\frac{1}{\sum_i(w^{(i)})^2}
$$

It equals $N$ for uniform weights and $1$ when a single particle has all the weight. Resample when it falls below a threshold such as $N/2$. Resampling at every step would discard good hypotheses unnecessarily.

::: info AMCL in Nav2
Nav2 provides differential and omnidirectional motion models but no Ackermann model. Ackermann cars usually use the differential model together with accurate odometry.
:::

## Choosing a system

| Sensors | Options | Notes |
| --- | --- | --- |
| 2D lidar | slam_toolbox, Cartographer | A good starting point for small indoor cars |
| 3D lidar + IMU | LIO-SAM, FAST-LIO2 | Need accurate extrinsics and time synchronization |
| Stereo or RGB-D camera, optional IMU | ORB-SLAM3, RTAB-Map | Sensitive to lighting, texture and motion blur |

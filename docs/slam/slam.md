# SLAM

<script setup>
import LoopDemo from '../.vitepress/demos/LoopDemo.vue'
</script>

<span id="lidar-scan-matching"></span><span id="point-to-point-icp"></span><span id="why-corridors-are-difficult"></span><span id="occupancy-grid-mapping"></span><span id="localization-in-an-existing-map"></span>

A car drives through an unknown building. It has no map, so it cannot find its place in one. And it does not know its poses, so it cannot simply draw a map. **SLAM**, simultaneous localization and mapping, solves both at once.

[Scan matching](./scan-matching) alone is not enough. It measures each small step well, but tiny errors add up, just as in [odometry](./odometry#how-fast-odometry-drifts). After a long corridor around a block, the car comes back to the start. In its map, however, the start is somewhere else:

<LoopDemo />

Now turn on "Close the loop". The car recognizes the place where it started. This single piece of information pulls the whole map into shape. It is called a **loop closure**, and it is the heart of SLAM.

## How a SLAM system works {#how-a-slam-system-works}

Most systems have four parts:

1. The **front end** estimates the motion from one scan to the next, with [scan matching](./scan-matching) or with features in camera images.
2. The **loop detection** compares the present scan with older ones, to find places where the car has been before.
3. The **back end** looks for the poses that fit all of these measurements best.
4. The **mapping** draws the [map](./mapping#occupancy-grid-mapping) from these poses.

Once the map is finished, the car only needs [localization](./mapping#localization-in-an-existing-map).

The rest of this page is about the back end.

## The pose graph {#pose-graph-optimization}

Draw a dot for each pose of the car, and a line for each measurement between two poses. This is the **pose graph**. In the demo, the green dots are the poses. Each one is connected to the next by odometry or scan matching. A loop closure is one more line, between two poses that are far apart in time but close in space.

Think of the lines as springs. Each spring wants its two poses to have exactly the measured distance and angle. A precise measurement is a stiff spring, and a poor one is a soft spring. If the measurements contradict each other, not all springs can relax. The best poses are those where the springs come to rest.

### SLAM as least squares {#slam-as-least-squares}

This picture is exactly a [least-squares problem](../background/least-squares#weights). Each measurement $k$ gives a residual $\mathbf r_k$, the difference between what the poses predict and what was measured. With independent Gaussian errors, the most likely poses $X$ have the smallest weighted sum of squares. The symbol $\arg\min$ means "the $X$ for which this is smallest":

$$
\boxed{\ X^*=\arg\min_X\sum_k\mathbf r_k(X)^\top\,\Omega_k\,\mathbf r_k(X),\qquad \Omega_k=\Sigma_k^{-1}\ }
$$

This is also the energy in the springs, and $\Omega_k$ is their stiffness.

### The residual {#residual}

A measurement says: "seen from pose $i$, the pose $j$ is at $\tilde{\mathbf t}_{ij}$ and turned by $\tilde\theta_{ij}$." The tilde marks measured values. The poses in the graph have the positions $\mathbf t_i$, $\mathbf t_j$ and the headings $\theta_i$, $\theta_j$. What do they predict?

The vector from $i$ to $j$ is $\mathbf t_j-\mathbf t_i$ in map coordinates. To see it from the car at pose $i$, turn it back by the heading of this car, with $R_i^\top$. The residual is the predicted value minus the measured one:

$$
\mathbf r_{ij}=\begin{bmatrix}
R_i^\top(\mathbf t_j-\mathbf t_i)-\tilde{\mathbf t}_{ij}\\
\operatorname{wrap}(\theta_j-\theta_i-\tilde\theta_{ij})
\end{bmatrix}
$$

The function wrap brings the angle into the range from $-180°$ to $180°$.

::: details Other forms of the residual
With transformation matrices $T_i$, which contain both the rotation and the position, the predicted relative pose is $T_i^{-1}T_j$. The mismatch is $\tilde T_{ij}^{-1}T_i^{-1}T_j$, which is the identity for a perfect fit. Many programs use this form, and it also works in 3D. In 2D, its position part is the one above, turned by $\tilde R_{ij}^\top$. If the errors in $x$ and $y$ have the same weight, this makes no difference. Some solvers use the matrix logarithm of the mismatch. For small residuals, it agrees to first order.
:::

### Solving it with Gauss–Newton {#gauss–newton-solution}

The rotation makes the problem nonlinear, so it is solved in steps with the [Gauss–Newton method](../background/least-squares#gauss-newton). Start with the poses from odometry. In each step, solve

$$
H\Delta=-\mathbf g,\qquad H=\sum J^\top\Omega J,\quad\mathbf g=\sum J^\top\Omega\,\mathbf r
$$

and move all poses by $\Delta$.

A building may have 10,000 poses. $H$ then has 30,000 rows and columns, and solving it like an ordinary system would need several gigabytes of memory and minutes for each step. But each measurement connects only two poses, so almost all entries of $H$ are zero. Special solvers use this and need less than a second. g2o, GTSAM and Ceres are well-known libraries for it.

::: details The Jacobian of a residual
The derivatives of $\mathbf r_{ij}$ with respect to the pose $i$ and the pose $j$ are

$$
\frac{\partial\mathbf r_{ij}}{\partial(\mathbf t_i,\theta_i)}=\begin{bmatrix}-R_i^\top&\frac{\partial R_i^\top}{\partial\theta_i}(\mathbf t_j-\mathbf t_i)\\\mathbf 0&-1\end{bmatrix},\qquad
\frac{\partial\mathbf r_{ij}}{\partial(\mathbf t_j,\theta_j)}=\begin{bmatrix}R_i^\top&\mathbf 0\\\mathbf 0&1\end{bmatrix}
$$

All other poses have the derivative zero. This is where the zeros in $H$ come from.
:::

### Why one pose must be fixed {#why-one-pose-must-be-fixed}

Take a finished map, move it 5 m to the right and turn it by $30°$. All distances and angles between the poses are still the same. No residual changes, so the measurements cannot tell which of the two maps is the right one.

There are three such directions, two shifts and one rotation. In these directions, $H$ has the [eigenvalue zero](../background/least-squares#uncertainty) and the system has no unique solution. The remedy is simple: decide that the first pose is the origin of the map, and do not move it. One can also add a residual that ties the first pose to the origin, which is called a prior.

::: details The same as a formula
Move all poses by the same transformation $T_g$. The relative poses stay the same:

$$
(T_gT_i)^{-1}(T_gT_j)=T_i^{-1}T_g^{-1}T_gT_j=T_i^{-1}T_j
$$
:::

## What a loop closure does {#what-a-loop-closure-does}

When the loop is closed, where does the error go? A small example in one dimension shows it.

A car makes $n$ steps, each with the standard deviation $\sigma_o$. Then a loop closure with the standard deviation $\sigma_l$ says that the total distance is wrong by $\epsilon$. Let $d_i$ be the correction of the step $i$. There is one residual for each step, which wants $d_i$ to be zero, and one for the loop closure, which wants the sum of all $d_i$ to be $\epsilon$:

$$
\min_{d}\ \sum_{i=1}^n\frac{d_i^2}{\sigma_o^2}+\frac{(\epsilon-\sum_id_i)^2}{\sigma_l^2}
$$

Set the derivative with respect to $d_i$ to zero:

$$
\frac{d_i}{\sigma_o^2}=\frac{\epsilon-\sum_jd_j}{\sigma_l^2}
$$

The right side is the same for all steps. So all corrections are equal, $d_i=d$, and their sum is $nd$. Solve for $d$:

$$
d=\frac{\sigma_o^2}{n\sigma_o^2+\sigma_l^2}\;\epsilon
$$

::: tip Example
After $n=38$ steps with $\sigma_o=3$ cm, the loop closure also has $\sigma_l=3$ cm and finds an error of $\epsilon=1.6$ m. Each step is corrected by $1.6/39=0.041$ m. This is a small correction for each step, but together they remove 97% of the error.
:::

**The error is spread evenly along the loop.** It does not appear as a jump at the end. In the demo, the typical error of all poses falls from 1.11 m to 0.18 m, although only the last pose was measured again.

## Wrong loop closures {#wrong-loop-closures}

A loop closure is powerful, and this makes it dangerous. Many corridors look alike. If the loop detection confuses two of them, a wrong spring pulls the map together at the wrong place.

<LoopDemo wrong />

Here the car believes that the upper corridor is the lower one. One correct loop closure and 38 good steps cannot resist it, because [least squares gives a large error a very strong pull](../background/least-squares#outliers).

There are two defenses. The first is to be careful: check each candidate with scan matching, and accept it only if the scans really fit and other loop closures agree. The second is a [robust kernel](../background/least-squares#outliers), which limits the pull. Try the two kernels in the demo:

| Kernel | Typical error of the poses |
| --- | --- |
| None | 4.77 m |
| Huber | 0.83 m |
| Cauchy | 0.18 m |

With the Huber kernel, the false match still pulls with a constant force. The Cauchy kernel ignores it almost completely, and the result is as good as without the false match.

But a strong kernel is not always better. Set the heading error of each step to $1.5°$. The odometry is then so far off that the *correct* loop closure also looks like an outlier. The Cauchy kernel ignores both, and the map stays bent. The usual remedy is to start with a weak kernel, and to make it stronger step by step as the map improves.

## Choosing a system {#choosing-a-system}

You do not have to write all this yourself. These open-source systems are widely used:

| Sensors | Systems | Notes |
| --- | --- | --- |
| 2D lidar | slam_toolbox, Cartographer | A good start for small cars indoors |
| 3D lidar with IMU | LIO-SAM, FAST-LIO2 | Need exact mounting positions and synchronized clocks |
| Stereo or depth camera, with or without IMU | ORB-SLAM3, RTAB-Map | Sensitive to light, plain walls and motion blur |

Whatever you choose, good odometry pays off. It gives the scan matching a good start, it helps in corridors, and it keeps the error small until the next loop closure.

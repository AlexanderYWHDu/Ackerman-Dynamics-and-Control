# Scan Matching

<script setup>
import IcpDemo from '../.vitepress/demos/IcpDemo.vue'
</script>

A lidar turns and measures the distance to the walls in all directions. The result is a **scan**, a few hundred points around the car. Half a second later, the car has moved, and the next scan looks a little different. If we find the motion that puts one scan on top of the other, we know how the car has moved.

This is called **scan matching**. It does not suffer from slipping wheels or a gyro bias. On robots with a lidar, it is the standard way to measure the motion precisely, or to correct the odometry.

## If the pairs are known {#known-pairs}

Assume for now that we know which points belong together. The point $\mathbf p_i$ of the new scan shows the same spot on the wall as the point $\mathbf q_i$ of the old one. We look for a rotation $R$ and a shift $\mathbf t$ that bring them together. This is a [least-squares](../background/least-squares) problem:

$$
E(R,\mathbf t)=\sum_{i=1}^n\|R\mathbf p_i+\mathbf t-\mathbf q_i\|^2
$$

It has a surprisingly simple solution.

**The shift.** Suppose the rotation is known already. The derivative with respect to $\mathbf t$ is zero at the best point:

$$
2\sum_i(R\mathbf p_i+\mathbf t-\mathbf q_i)=0
\quad\Longrightarrow\quad
\mathbf t=\bar{\mathbf q}-R\bar{\mathbf p}
$$

The bars stand for the average of all points. So the best shift puts the centers of the two scans on top of each other.

**The rotation.** From now on, measure all points from the center of their scan, $\mathbf p_i'=\mathbf p_i-\bar{\mathbf p}$ and $\mathbf q_i'=\mathbf q_i-\bar{\mathbf q}$. Only the rotation is left. Multiply the square out. A rotation does not change lengths, so

$$
E=\sum_i\big(\|\mathbf p_i'\|^2+\|\mathbf q_i'\|^2\big)-2\sum_i\mathbf q_i'\cdot(R\mathbf p_i')
$$

The first sum does not depend on $R$. We have to make the second one as large as possible. Write it with the angle $\theta$ of the rotation:

$$
\sum_i\mathbf q_i'\cdot(R\mathbf p_i')=c\cos\theta+s\sin\theta,\qquad
c=\sum_i\mathbf p_i'\cdot\mathbf q_i',\quad
s=\sum_i(p'_{ix}q'_{iy}-p'_{iy}q'_{ix})
$$

This is the dot product of the vectors $(c,s)$ and $(\cos\theta,\sin\theta)$. It is largest when both point in the same direction. The function $\operatorname{atan2}(s,c)$ gives the angle of the vector $(c,s)$, correct in all four quadrants:

$$
\boxed{\ \theta=\operatorname{atan2}(s,c),\qquad \mathbf t=\bar{\mathbf q}-R\bar{\mathbf p}\ }
$$

::: tip Example
Two points $\mathbf p'=(1,0)$ and $(-1,0)$ belong to $\mathbf q'=(0,1)$ and $(0,-1)$. Then $c=0$ and $s=1+1=2$. The angle is $\operatorname{atan2}(2,0)=90°$, as expected.
:::

::: details In three dimensions
With 3D points, a rotation has three angles, and the trick with one angle does not work. The sum is $\operatorname{tr}(R\,M)$ with the matrix $M=\sum_i\mathbf p_i'\mathbf q_i'^\top$. A singular value decomposition $M=U\Sigma V^\top$ gives the best rotation:

$$
R=V\operatorname{diag}\big(1,1,\det(VU^\top)\big)\,U^\top
$$

The determinant makes sure that the result is a rotation and not a mirror image.
:::

## If the pairs are not known: ICP {#point-to-point-icp}

<span id="lidar-scan-matching"></span>

A lidar does not tell us which points belong together. The **iterative closest point** method, ICP, simply guesses:

1. Pair each point of the new scan with the nearest point of the old one.
2. Compute the best $R$ and $\mathbf t$ for these pairs, and move the scan.
3. Repeat until nothing changes.

Most of the pairs are wrong at first. But if the start is not too bad, they are wrong in a useful way: they pull the scan in the right direction. In the next round, more pairs are right.

<IcpDemo />

Move the slider and watch the walls slide together. After about 30 iterations, the scans lie on top of each other.

The error can only become smaller. Step 2 finds the best motion for the pairs, and step 1 replaces a pair only by a closer one. So ICP always comes to an end. But it may end in the wrong place, because it only goes downhill. Set the slider back to 0, use the knob to turn the car to the left until it points straight up or further, and try again. The scan now locks onto the wrong walls and stays there.

This is why ICP needs a good first guess. [Odometry](./odometry) provides it. Over a short time its drift is small, and scan matching removes the rest.

::: details Better pairs: from points to lines
The two scans hit the wall at different spots, so the nearest point is never exactly the right one. This is why many iterations are needed, and why a small error remains. Most programs therefore measure the distance from a point to the *line* of the wall. A shift along the wall then costs nothing, as it should be, and only a few iterations are needed.

The residual is the distance across the wall, with the unit normal $\mathbf n_i$ of the wall:

$$
r_i=\mathbf n_i\cdot(R\mathbf p_i+\mathbf t-\mathbf q_i)
$$

There is no direct formula for the best motion now. It is computed with [Gauss–Newton](../background/least-squares#gauss-newton).
:::

## Why corridors are difficult {#why-corridors-are-difficult}

Look at the same method in a long corridor. The lidar does not reach the ends.

<IcpDemo corridor />

Move the slider. ICP turns the scan correctly and puts it between the walls. But it does not notice that the car has moved 70 cm along the corridor. The two walls look the same from everywhere.

This is not a weakness of ICP. The scan simply does not contain the information. The [least-squares page](../background/least-squares#uncertainty) shows how to see this: look at the matrix $\mathcal I=\sum_iJ_i^\top J_i$, which describes the information in all residuals. It is the matrix $H$ of that page with equal weights.

Consider a small shift $(t_x,t_y)$ and a small rotation $\theta$. How does the distance of a point across the wall change? A shift changes it by $n_xt_x+n_yt_y$. A rotation moves the point $\mathbf p$ by $\theta\,(-p_y,p_x)$. Together,

$$
J_i=\big[\,n_{ix}\quad n_{iy}\quad p_{ix}n_{iy}-p_{iy}n_{ix}\,\big]
$$

If the corridor runs along the $x$ axis, every normal is $(0,\pm1)$. The first entry of every $J_i$ is zero. So the first row and the first column of $\mathcal I$ are zero, and

$$
\mathcal I\begin{bmatrix}1\\0\\0\end{bmatrix}=\mathbf 0
$$

The information about a shift along $x$ is zero, and its uncertainty is infinite.

A program can check this. It computes the eigenvalues of $\mathcal I$. If one of them is close to zero, its eigenvector shows the direction that the scan cannot measure. In this direction the program should use the odometry, and in all others the scan. A single door frame or a trash can in the corridor is enough to solve the problem.

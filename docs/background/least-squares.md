# Least Squares

<script setup>
import LineFitDemo from '../.vitepress/demos/LineFitDemo.vue'
import LocateDemo from '../.vitepress/demos/LocateDemo.vue'
import KernelFigure from '../.vitepress/demos/KernelFigure.vue'
</script>

A robot usually has more measurements than unknowns, and they contradict each other a little because of the noise. No answer fits all of them. **Least squares** finds the answer that fits best.

It is the most used tool in localization and mapping. [Scan matching](../slam/scan-matching) and [SLAM](../slam/slam) are both least-squares problems. The only difference is what is measured and what is unknown.

## Fitting a line {#fitting-a-line}

Measure some points $(x_i,y_i)$ on a wall. Which line $y=mx+c$ describes the wall?

For any choice of $m$ and $c$, each point has an error, the vertical distance between the line and the point. It is called the **residual**:

$$
r_i=mx_i+c-y_i
$$

Choose the line with the smallest sum of squares, $E=\sum_ir_i^2$.

<LineFitDemo />

### The normal equations {#normal-equations}

Write all residuals as one vector. The unknowns are $\boldsymbol\theta=[m,c]^\top$:

$$
\mathbf r=\underbrace{\begin{bmatrix}x_1&1\\x_2&1\\\vdots&\vdots\end{bmatrix}}_{J}\begin{bmatrix}m\\c\end{bmatrix}-\begin{bmatrix}y_1\\y_2\\\vdots\end{bmatrix}=J\boldsymbol\theta-\mathbf y
$$

The sum of squares is $E=\mathbf r^\top\mathbf r$. Multiply out:

$$
E=\boldsymbol\theta^\top J^\top J\,\boldsymbol\theta-2\,\boldsymbol\theta^\top J^\top\mathbf y+\mathbf y^\top\mathbf y
$$

This is a parabola in several dimensions, open at the top. At its lowest point the gradient is zero. The rules for vectors look like the ones for numbers: for a symmetric matrix $A$, the gradient of $\boldsymbol\theta^\top A\boldsymbol\theta$ is $2A\boldsymbol\theta$, and the gradient of $\boldsymbol\theta^\top\mathbf b$ is $\mathbf b$. This gives

$$
2J^\top J\,\boldsymbol\theta-2J^\top\mathbf y=0
\quad\Longrightarrow\quad
\boxed{\ J^\top J\,\boldsymbol\theta=J^\top\mathbf y\ }
\tag{1}
$$

These are the **normal equations**. There may be thousands of points, but the system has only as many equations as unknowns. Here it is $2\times2$.

::: tip Example
Four points: $(1,1.1)$, $(2,1.9)$, $(3,3.2)$ and $(4,3.8)$. Multiply $J^\top J$ and $J^\top\mathbf y$ out:

$$
\begin{bmatrix}30&10\\10&4\end{bmatrix}\begin{bmatrix}m\\c\end{bmatrix}=\begin{bmatrix}29.7\\10\end{bmatrix}
$$

The solution is $m=0.94$ and $c=0.15$.
:::

## Why squares, and which weights {#weights}

Why not add up the distances themselves, or their fourth powers? The squares come from the [bell curve](./probability#gaussian).

Suppose each measurement has an independent Gaussian error with the standard deviation $\sigma_i$. The probability of all measurements together is the product of the single ones. In a product of exponentials, the exponents add up:

$$
p\propto\prod_i\exp\left(-\frac{r_i^2}{2\sigma_i^2}\right)=\exp\left(-\frac12\sum_i\frac{r_i^2}{\sigma_i^2}\right)
$$

The most likely answer makes this as large as possible, so it makes the sum in the exponent as small as possible. It is the least-squares answer, and it also tells us the weights: **each residual is divided by its standard deviation.** A measurement with half the error counts four times as much.

If a measurement has several components with the covariance $\Sigma$, the square divided by the variance becomes $\mathbf r^\top\Sigma^{-1}\mathbf r$. The inverse $\Omega=\Sigma^{-1}$ is called the **information matrix**. The general problem is

$$
\min\ \sum_i\mathbf r_i^\top\Omega_i\,\mathbf r_i
$$

With these weights, the matrix $J^\top J$ in (1) becomes $J^\top\Omega J$, and $J^\top\mathbf y$ becomes $J^\top\Omega\,\mathbf y$.

## When the problem is not linear: Gauss–Newton {#gauss-newton}

Now a robot measures its distance to three beacons with known positions $\mathbf b_i$. Where is it? The residuals are

$$
r_i(\mathbf p)=\|\mathbf p-\mathbf b_i\|-d_i
$$

They contain a root, so $\mathbf r$ is not $J\boldsymbol\theta-\mathbf y$ anymore, and (1) cannot be used directly.

The remedy is the same as for [nonlinear systems](./linear-systems): replace the function by a linear one near the present guess. Let $J$ be the matrix of the derivatives of all residuals. For a small step $\Delta$,

$$
\mathbf r(\mathbf p+\Delta)\approx\mathbf r+J\Delta
$$

This is linear in $\Delta$. Now the problem looks like the line fit, with $\Delta$ as the unknown and $-\mathbf r$ in the place of $\mathbf y$. The normal equations become

$$
\boxed{\ H\Delta=-\mathbf g,\qquad H=J^\top\Omega J,\quad \mathbf g=J^\top\Omega\,\mathbf r\ }
\tag{2}
$$

Solve for $\Delta$, move there, and repeat from the new point. This is the **Gauss–Newton method**.

For a beacon, the derivative of the distance is the unit vector from the beacon to the robot. This makes sense: a step straight away from the beacon increases the distance by the length of the step, and a step across does not change it. Each row of $J$ is such a vector.

<LocateDemo />

A few steps are usually enough. But the method only walks downhill from where it starts. With a poor first guess, it can end at the wrong place.

Try it: put the three beacons in a row from left to right, at half the height of the picture, and leave the guess above the row. The circles now cross at two places, one below the row and one above it. The method ends at the upper one, but the robot is at the lower one. Drag the guess below the row, and the answer is right. This is why SLAM systems put so much effort into a good first guess.

## How good is the answer? {#uncertainty}

The solution depends on noisy measurements, so it has an error too. How large is it?

Near the solution, $\Delta=-H^{-1}J^\top\Omega\,\mathbf r$. If the measurements have the errors $\mathbf n$ with the covariance $\Sigma=\Omega^{-1}$, the answer has the error $H^{-1}J^\top\Omega\,\mathbf n$, up to the sign. The rule [$P'=FPF^\top$](./probability#propagation) with $F=H^{-1}J^\top\Omega$ gives its covariance:

$$
P=H^{-1}J^\top\Omega\,\Sigma\,\Omega JH^{-1}=H^{-1}\,(J^\top\Omega J)\,H^{-1}=H^{-1}
$$

So the matrix $H$ is worth more than just the solution. **Its inverse is the covariance of the answer.** The red ellipse in the demo is computed like this. $H$ itself is the information that all measurements bring together.

Drag the three beacons close to each other, on the right side of the robot. All rows of $J$ then point in almost the same direction. The distance to the beacons is still known well, but not the position across, and the ellipse becomes long.

In the extreme case, there is a direction $\mathbf w$ in which no residual changes at all, $J\mathbf w=0$. Then

$$
H\mathbf w=J^\top\Omega J\mathbf w=0
$$

$H$ has the eigenvalue zero and no inverse. The measurements simply do not contain this information, and no algorithm can find it. This happens to a robot in a [long corridor](../slam/scan-matching#why-corridors-are-difficult) and to a [map without a fixed point](../slam/slam#why-one-pose-must-be-fixed).

## Outliers {#outliers}

Go back to the line demo and drag the last point far down. The whole line follows, away from five good points. A single wrong measurement can ruin the result.

The square is to blame. The pull of a point on the solution is the derivative of its cost. For a squared residual $r^2$ it is proportional to $r$: the further away, the stronger it pulls. This is right for Gaussian noise, where large errors almost never happen. But real sensors sometimes measure something else entirely, such as a person walking by.

**Robust kernels** limit the pull. Replace the squared error $s=\mathbf r^\top\Omega\,\mathbf r$ by a function $\rho(s)$ that grows more slowly. The chain rule gives the gradient

$$
\nabla\sum\rho(s)=\sum\rho'(s)\,\nabla s
$$

This is the ordinary gradient, with an additional weight $w=\rho'(s)$ for each measurement. So the program does not need a new method. It computes the weights from the present residuals, solves the weighted least-squares problem, and repeats.

Two common choices, with a threshold $c$ of a few standard deviations:

$$
\text{Huber:}\quad w=\begin{cases}1&\sqrt s\le c\\c/\sqrt s&\sqrt s>c\end{cases}
\qquad\qquad
\text{Cauchy:}\quad w=\frac{1}{1+s/c^2}
$$

<KernelFigure />

With the Huber kernel, the pull stays constant beyond the threshold. With the Cauchy kernel, it even becomes weaker again, so a point that is far off is almost ignored. This has a price. If the first guess is poor, good measurements also look like outliers, and the Cauchy kernel ignores them too.

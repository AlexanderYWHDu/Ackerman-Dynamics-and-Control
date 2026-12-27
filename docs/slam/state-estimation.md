# Kalman Filter

<script setup>
import KalmanDemo from '../.vitepress/demos/KalmanDemo.vue'
import EkfDemo from '../.vitepress/demos/EkfDemo.vue'
import BiasDemo from '../.vitepress/demos/BiasDemo.vue'
</script>

<span id="odometry-and-state-estimation"></span><span id="ackermann-odometry"></span><span id="distance-and-heading-from-the-wheels"></span><span id="position-update"></span><span id="how-fast-odometry-drifts"></span>

[Odometry](./odometry) is smooth and fast, but it drifts. A lidar or a camera can see fixed objects and does not drift, but each measurement is noisy, and measurements come less often. The **Kalman filter** combines the two, and gets the best of both.

It repeats two steps:

1. **Predict:** move the estimate with the odometry. The uncertainty grows.
2. **Update:** compare with a measurement and correct the estimate. The uncertainty shrinks.

You need three tools from the [probability page](../background/probability): covariance matrices, $P'=FPF^\top+Q$, and the combination of two estimates.

## The idea in one dimension {#one-dimension}

A car drives along a corridor. In each step it moves about 50 cm, with a random error of $\sigma_m=10$ cm. After each step, a lidar measures the position with an error of $\sigma_z=20$ cm. The filter stores only two numbers, its estimate $\hat x$ and the variance $P$.

**Predict.** The car moves by $u=0.5$ m. The estimate moves with it, and the [variances add](../background/probability#the-spread-of-a-number):

$$
\hat x^-=\hat x+u,\qquad P^-=P+\sigma_m^2
$$

The minus sign marks values after the prediction and before the measurement.

**Update.** Now there are two independent estimates of the same position: the prediction with the variance $P^-$, and the measurement $z$ with the variance $\sigma_z^2$. We know how to [combine them](../background/probability#fusion):

$$
K=\frac{P^-}{P^-+\sigma_z^2},\qquad
\hat x=\hat x^-+K(z-\hat x^-),\qquad
P=(1-K)P^-
$$

That is the whole filter.

<KalmanDemo />

::: tip Example
At the start, $\sigma=15$ cm, so $P=0.0225$ m². After one move, $P^-=0.0225+0.01=0.0325$ m², or $\sigma=18$ cm. The gain is $K=0.0325/(0.0325+0.04)=0.45$. After the measurement, $P=0.55\cdot0.0325=0.0179$ m², or $\sigma=13.4$ cm.
:::

Continue with the slider. The uncertainty does not go to zero, and it does not grow without end. It settles at 12.5 cm after each measurement. There, each measurement removes exactly as much uncertainty as each move adds. This is better than the lidar alone with its 20 cm.

Now change the two noises. With a poor sensor, the gain becomes small, and the filter relies on the motion. With a poor motion model, it follows the measurements.

## Several states and nonlinear models {#from-bayes-rule-to-the-kalman-filter}

The pose of a car has three numbers, $\mathbf x=[x,y,\psi]^\top$, and the motion contains sines and cosines. Two changes are needed. The variance becomes a covariance matrix $P$. And the nonlinear functions are replaced by linear ones near the present estimate, just as in [linearization](../background/linear-systems). With this second change, the filter is called the **extended Kalman filter**, or EKF.

::: details What the filter computes in general
Behind the filter is a more general rule, which holds for any distribution. Let $\mathbf z_{1:k}$ be all measurements up to step $k$. Assume that the next state depends only on the present one, and that each measurement depends only on the state at that time. Then the belief about the state follows from two steps:

$$
\begin{aligned}
\text{predict:}\quad p(\mathbf x_k\mid\mathbf z_{1:k-1})&=\int p(\mathbf x_k\mid\mathbf x_{k-1},\mathbf u_k)\,p(\mathbf x_{k-1}\mid\mathbf z_{1:k-1})\,d\mathbf x_{k-1}\\
\text{update:}\quad p(\mathbf x_k\mid\mathbf z_{1:k})&\propto p(\mathbf z_k\mid\mathbf x_k)\,p(\mathbf x_k\mid\mathbf z_{1:k-1})
\end{aligned}
$$

The first line adds up all the ways to get to $\mathbf x_k$. The second one is Bayes' rule. If the models are linear and the noise is Gaussian, the belief stays Gaussian in both steps. Then its mean and its covariance say everything, and the two lines become the Kalman filter. The [particle filter](./mapping#localization-in-an-existing-map) follows the same two lines without this assumption.
:::

### Prediction {#prediction}

The motion model $f$ computes the next state from the present one and the input $\mathbf u$. The input has an error $\mathbf w$ with the covariance $Q_u$, because the wheels and the servo do not do exactly what they are told:

$$
\mathbf x_k=f(\mathbf x_{k-1},\mathbf u_k+\mathbf w_k)
$$

The estimate simply goes through $f$. For the uncertainty, we need to know what $f$ does to a small error $\boldsymbol\epsilon=\mathbf x-\hat{\mathbf x}$, the difference between the true state and the estimate. Its derivatives tell us. Let $F$ be the matrix of the derivatives with respect to the state, and $G$ the one with respect to the input:

$$
\boldsymbol\epsilon_k^-\approx F\boldsymbol\epsilon_{k-1}+G\mathbf w_k,\qquad
F=\frac{\partial f}{\partial\mathbf x},\quad G=\frac{\partial f}{\partial\mathbf u}
$$

Both parts change the covariance by the rule $FPF^\top$. They are independent, so they add up:

$$
\boxed{\ \hat{\mathbf x}^-=f(\hat{\mathbf x},\mathbf u),\qquad
P^-=FPF^\top+GQ_uG^\top\ }
\tag{1}
$$

**For the car.** The inputs are the speed and the steering angle, $\mathbf u=[v,\delta]^\top$. One step of the [bicycle model](../modeling/kinematics#bicycle-model) is

$$
f=\begin{bmatrix}x+v\cos\psi\,\Delta t\\y+v\sin\psi\,\Delta t\\\psi+\frac vL\tan\delta\,\Delta t\end{bmatrix}
$$

Take the derivative of each row with respect to $x$, $y$ and $\psi$, and then with respect to the two inputs. The derivative of $\tan\delta$ is $1/\cos^2\delta$:

$$
F=\begin{bmatrix}1&0&-v\sin\psi\,\Delta t\\0&1&v\cos\psi\,\Delta t\\0&0&1\end{bmatrix},\qquad
G=\begin{bmatrix}\cos\psi\,\Delta t&0\\\sin\psi\,\Delta t&0\\\frac{\tan\delta}{L}\Delta t&\frac{v}{L\cos^2\delta}\Delta t\end{bmatrix}
$$

Look at the last column of $F$. A heading error moves the position by $v\Delta t$ times $(-\sin\psi,\cos\psi)$, which is the direction across the car. This is the sideways drift from the [odometry page](./odometry#how-fast-odometry-drifts), now as a matrix.

### Update {#update}

A sensor does not measure the state directly. A function $h$ says what it should measure in a given state, and $\mathbf n$ is its noise with the covariance $R$:

$$
\mathbf z=h(\mathbf x)+\mathbf n
$$

Compare the real measurement with the expected one. The difference is called the **innovation**, because it contains what is new:

$$
\boldsymbol\nu=\mathbf z-h(\hat{\mathbf x}^-)
$$

Correct the prediction in proportion to it, with a gain matrix $K$:

$$
\hat{\mathbf x}=\hat{\mathbf x}^-+K\boldsymbol\nu
$$

$K$ has one row for each state and one column for each measured value. How should it be chosen? So that the remaining uncertainty is as small as possible. With $H=\partial h/\partial\mathbf x$, the answer looks like the one in one dimension:

$$
\boxed{\ K=P^-H^\top S^{-1},\qquad S=HP^-H^\top+R,\qquad P=(I-KH)P^-\ }
\tag{2}
$$

$S$ is the covariance of the innovation. It contains the uncertainty of the prediction, translated into the units of the sensor, plus the noise of the sensor. With one state and $H=1$, we get $K=P^-/(P^-+R)$ as before.

::: details Where the gain comes from
The innovation is $\boldsymbol\nu\approx H\boldsymbol\epsilon^-+\mathbf n$, where $\boldsymbol\epsilon^-=\mathbf x-\hat{\mathbf x}^-$ is the error of the prediction. After the correction, the error is

$$
\boldsymbol\epsilon=\boldsymbol\epsilon^--K\boldsymbol\nu=(I-KH)\,\boldsymbol\epsilon^--K\mathbf n
$$

The two parts are independent. For any gain $K$, good or bad, the covariance is therefore

$$
P=(I-KH)P^-(I-KH)^\top+KRK^\top
\tag{3}
$$

The sum of all variances is the sum of the diagonal, the trace of $P$. Multiply (3) out:

$$
\operatorname{tr}P=\operatorname{tr}P^--2\operatorname{tr}(KHP^-)+\operatorname{tr}(KSK^\top)
$$

This is a parabola in the entries of $K$. Its derivative is zero at the lowest point. Two rules are needed, which you can check entry by entry: the derivative of $\operatorname{tr}(KA)$ is $A^\top$, and the one of $\operatorname{tr}(KSK^\top)$ is $2KS$ for a symmetric $S$:

$$
\frac{\partial\operatorname{tr}P}{\partial K}=-2P^-H^\top+2KS=0
\quad\Longrightarrow\quad K=P^-H^\top S^{-1}
$$

With this gain, $KSK^\top=P^-H^\top K^\top$. Two of the terms in (3) cancel, and $P=(I-KH)P^-$ remains.

In a program, (3) is safer than the short form. It keeps $P$ symmetric and positive even with rounding errors. It is called the Joseph form.
:::

### Example: range and bearing to a landmark {#example-range-and-bearing-to-a-landmark}

The car knows that there is a pole at $(m_x,m_y)$. Its sensor measures the distance to the pole and the angle at which it sees it. With $d_x=m_x-x$, $d_y=m_y-y$ and $q=d_x^2+d_y^2$, it should measure the following. The function $\operatorname{atan2}(y,x)$ is the angle of the vector $(x,y)$, correct in all four quadrants:

$$
h(\mathbf x)=\begin{bmatrix}\sqrt q\\\operatorname{atan2}(d_y,d_x)-\psi\end{bmatrix}
$$

The derivatives with respect to $x$, $y$ and $\psi$ are

$$
H=\begin{bmatrix}-\dfrac{d_x}{\sqrt q}&-\dfrac{d_y}{\sqrt q}&0\\[2ex]\dfrac{d_y}{q}&-\dfrac{d_x}{q}&-1\end{bmatrix}
$$

Check the signs with a picture. If the car moves toward the pole, the distance becomes smaller, so the first row is negative along $(d_x,d_y)$. If the car turns to the left, the pole moves to the right, which gives the $-1$.

In the demo, a car drives a circle. Its speed and its steering have large random errors.

<EkfDemo />

Drag the time back to the start and watch the ellipses:

- **No landmark.** The ellipse grows all the time.
- **One landmark.** Two numbers per measurement cannot fix three states. The car could be anywhere on a circle around the landmark, as long as the heading fits. The ellipse stays long in this direction, and only gets help from the motion.
- **Two or three landmarks.** The ellipse becomes small, and the estimate follows the truth.

One drive can be lucky or unlucky. In 200 simulated drives, the typical position error at the end is 69 cm without a landmark, 38 cm with one, 6 cm with two and 4 cm with three.

## Estimating the gyro bias {#estimating-the-gyro-bias}

The filter can also estimate things that nobody measures. The most useful one is the [bias of the gyro](./odometry#how-fast-odometry-drifts). Simply add it to the state:

$$
\begin{bmatrix}\psi_{k+1}\\b_{k+1}\end{bmatrix}=
\underbrace{\begin{bmatrix}1&-\Delta t\\0&1\end{bmatrix}}_{F}
\begin{bmatrix}\psi_k\\b_k\end{bmatrix}+\begin{bmatrix}\Delta t\\0\end{bmatrix}\omega_{z,k}
$$

The first row says that the heading changes by the measured rate minus the bias. The second one says that the bias stays the same.

How can the filter find the bias? Suppose that a lidar measures the heading once per second. If the bias is wrong, the predicted heading is always off to the same side. The entry $-\Delta t$ in $F$ connects the two errors in the covariance matrix, and the update then corrects both.

<BiasDemo />

For the first 15 s, there are no heading measurements. The heading error grows evenly, and the filter knows that it knows nothing: the band becomes wider. With the first few measurements, both errors disappear. Set "Heading measured from" to "never", and the bias stays unknown for the whole drive.

There is a mathematical test for this. A state can be estimated if it is **observable**, which means that different states lead to different measurements. The heading measurement is $H=[1\ \ 0]$. Now and one step later, it gives

$$
\begin{bmatrix}H\\HF\end{bmatrix}=\begin{bmatrix}1&0\\1&-\Delta t\end{bmatrix}
$$

The matrix has an inverse, so two headings at different times are enough to compute both states. Without any heading measurement, a turning car and a bias look the same to the gyro.

**Standing still is a measurement too.** If the car knows that it is not moving, the true turning rate is zero, and the gyro shows the bias directly. By averaging over the time $T$, the error becomes $N/\sqrt T$. In the demo, $N=0.23°/\sqrt{\text s}$. After 3 s of standing still, the bias is known to $0.23/\sqrt3=0.13°$/s before the car even starts. Set the heading measurement to "never" to see this alone. The demo shows two standard deviations, $\pm0.26°$/s.

This is why many robots ask you not to move them right after they are switched on. Every later stop can be used in the same way.

## Practical notes {#implementation-notes}

- **Wrap the angles.** The difference between $179°$ and $-179°$ is $2°$, not $358°$. Bring every difference of angles into the range from $-180°$ to $180°$ before using it.
- **Use the time of the measurement**, not the time when the message arrives. At 2 m/s, a delay of 50 ms is an error of 10 cm.
- **Reject outliers.** The filter knows how large the innovation should be. The number $\boldsymbol\nu^\top S^{-1}\boldsymbol\nu$ is its squared size, measured in standard deviations. It follows the $\chi^2$ distribution (chi-squared) with as many degrees of freedom as there are measured values. In only 1% of the cases, it is above 6.6 for one value, 9.2 for two and 11.3 for three. Ignore such a measurement.
- **Do not trust $P$ blindly.** The filter believes the noise values that you gave it. If the real noise is larger, or the linearization is poor, the true error is larger than $P$ says.
- **Measure where the sensors are mounted.** A wrong mounting position causes errors that depend on the motion. No choice of covariances repairs this.

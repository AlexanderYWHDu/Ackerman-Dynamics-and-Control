# Probability

<script setup>
import NoiseDemo from '../.vitepress/demos/NoiseDemo.vue'
import CovarianceDemo from '../.vitepress/demos/CovarianceDemo.vue'
import PropagationDemo from '../.vitepress/demos/PropagationDemo.vue'
import FusionDemo from '../.vitepress/demos/FusionDemo.vue'
</script>

No sensor is exact. If the car measures the same distance ten times, it gets ten different numbers. To work with such numbers, a program has to know not only the value, but also how far it can be trusted.

This page collects the tools for that. The pages on [odometry](../slam/odometry), the [Kalman filter](../slam/state-estimation) and [SLAM](../slam/slam) use all of them:

1. the spread of a single number,
2. the bell curve,
3. the spread of several numbers at once,
4. how the spread changes when the car moves, and
5. how to combine two sources of information.

## The spread of a number

A **random variable** $x$ is a number that comes out differently each time, such as the reading of a distance sensor. Two values describe it.

The **mean** $\mu$ is the average over very many readings. It is written with the symbol $\mathbb E$, for "expected value":

$$
\mu=\mathbb E[x]
$$

The **variance** is the average squared distance from the mean:

$$
\sigma^2=\mathbb E\big[(x-\mu)^2\big]
$$

Its root $\sigma$ is the **standard deviation**. It has the same unit as $x$ and says how large a typical error is.

Two rules are used all the time. If you multiply $x$ by a number $a$, all errors grow by the factor $a$, and their squares by $a^2$:

$$
\operatorname{Var}(ax)=a^2\operatorname{Var}(x)
$$

If you add two random numbers that do not influence each other, their variances add:

$$
\operatorname{Var}(x+y)=\operatorname{Var}(x)+\operatorname{Var}(y)
\tag{1}
$$

The reason is $(a+b)^2=a^2+2ab+b^2$. Take the average with the errors $a$ of $x$ and $b$ of $y$. When the errors are **independent**, the product $ab$ is positive as often as negative, and its average is zero.

### Why averaging helps {#averaging}

Take $n$ readings with the same $\sigma$ and average them. By (1), the sum has the variance $n\sigma^2$. Dividing by $n$ divides the variance by $n^2$, which leaves $\sigma^2/n$. The standard deviation of the average is

$$
\sigma_{avg}=\frac{\sigma}{\sqrt n}
$$

Four times as many readings halve the error.

<NoiseDemo />

There is a limit. Averaging removes only errors that are different each time. If the sensor always reads 3 cm too much, so does the average. A constant error is called a **bias**.

## The bell curve {#gaussian}

Many errors are the sum of many small ones. Such sums follow the same curve, whatever the small errors look like. It is the **Gaussian** or normal distribution, with the density

$$
p(x)=\frac{1}{\sqrt{2\pi\sigma^2}}\,\exp\left(-\frac{(x-\mu)^2}{2\sigma^2}\right)
$$

The density is not a probability itself. The probability that $x$ lies between two values is the area under the curve between them. For every Gaussian,

- 68% of the values are within $1\sigma$ of the mean, and
- 95% are within $2\sigma$.

The factor in front makes the total area 1. What matters for us is the exponent: it contains the squared error, divided by the variance. This square is the reason why least squares appears [everywhere](./least-squares#weights) in these notes.

We write $x\sim\mathcal N(\mu,\sigma^2)$ for "x follows a Gaussian with this mean and variance".

## Several numbers at once {#covariance}

The position of a car has two coordinates, and their errors are often connected. Suppose the car drives diagonally and does not know exactly how far. If it is further to the right than it believes, it is also further up.

Let $\boldsymbol\epsilon$ be the vector of the errors. The averages of all products of two errors form the **covariance matrix**:

$$
P=\mathbb E\big[\boldsymbol\epsilon\boldsymbol\epsilon^\top\big]=
\begin{bmatrix}\mathbb E[\epsilon_x^2]&\mathbb E[\epsilon_x\epsilon_y]\\\mathbb E[\epsilon_x\epsilon_y]&\mathbb E[\epsilon_y^2]\end{bmatrix}
$$

The variances are on the diagonal. The number next to them, the **covariance**, says how the two errors are connected. It is positive if they tend to have the same sign, negative if they tend to have opposite signs, and zero if they are independent. The matrix is symmetric.

The covariance divided by both standard deviations is the **correlation**. It lies between $-1$ and $1$.

<CovarianceDemo />

For a single number, 95% of the values are within $2\sigma$. For two numbers at once, only 86% are inside the ellipse, because either of the two can be far off.

The cloud is an ellipse. Its axes point along the eigenvectors of $P$, and the standard deviations along them are the roots of the eigenvalues. With a strong correlation, the ellipse is long and thin. The two coordinates are then both uncertain, but one combination of them is known well.

The density in several dimensions has the same form as before. The squared error divided by the variance becomes a product with the inverse matrix:

$$
p(\boldsymbol\epsilon)\propto\exp\left(-\tfrac12\,\boldsymbol\epsilon^\top P^{-1}\boldsymbol\epsilon\right)
$$

The sign $\propto$ means "equal up to a constant factor".

## What motion does to the spread {#propagation}

The car knows its state with the covariance $P$. Then it moves. How uncertain is it afterward?

Let the motion be linear, so the error changes by a matrix, $\boldsymbol\epsilon'=F\boldsymbol\epsilon$. Insert this into the definition. $F$ is not random, so it can be moved out of the average:

$$
P'=\mathbb E\big[F\boldsymbol\epsilon\,(F\boldsymbol\epsilon)^\top\big]
=F\,\mathbb E\big[\boldsymbol\epsilon\boldsymbol\epsilon^\top\big]\,F^\top=FPF^\top
$$

This is the matrix version of $\operatorname{Var}(ax)=a^2\operatorname{Var}(x)$. If the motion adds an independent error with the covariance $Q$, the two add up as in (1):

$$
\boxed{\ P'=FPF^\top+Q\ }
\tag{2}
$$

::: tip Example
A car drives a distance $s$ along a road. Its state is the offset $y$ and the heading $\psi$. A heading error moves the car sideways, $y'=y+s\psi$, so

$$
F=\begin{bmatrix}1&s\\0&1\end{bmatrix},\qquad
FPF^\top=\begin{bmatrix}\sigma_y^2+s^2\sigma_\psi^2&s\sigma_\psi^2\\s\sigma_\psi^2&\sigma_\psi^2\end{bmatrix}
$$

With $\sigma_y=3$ cm, $\sigma_\psi=1°=0.0175$ and $s=3$ m, the heading contributes $5.2$ cm. Together this is $\sqrt{3^2+5.2^2}=6.0$ cm.
:::

<PropagationDemo />

Notice what happened to the covariance. At the start, the two errors were independent. After driving they are connected: a car that is too far to the left probably points too far to the left. So a later measurement of the offset will also correct the heading, although nobody measures the heading. This effect is what makes the Kalman filter so useful.

## Learning from a measurement: Bayes' rule {#bayes}

A sensor tells the robot "there is a wall". How sure can it be?

It depends on two things: how reliable the sensor is, and how likely a wall was before. **Conditional probabilities** describe this. $p(z\mid x)$ is the probability of the measurement $z$ if the state is $x$. The sensor's data sheet gives this. We want the opposite, $p(x\mid z)$, the probability of the state after we have seen the measurement.

The probability that both happen can be written in two ways:

$$
p(x,z)=p(z\mid x)\,p(x)=p(x\mid z)\,p(z)
$$

Divide by $p(z)$. This is **Bayes' rule**:

$$
\boxed{\ p(x\mid z)=\frac{p(z\mid x)\,p(x)}{p(z)}\ }
$$

$p(x)$ is what we believed before, the **prior**. $p(x\mid z)$ is the belief afterward, the **posterior**. The denominator does not depend on $x$. It only makes sure that all probabilities add up to 1. So the rule is often written as

$$
\text{posterior}\ \propto\ \text{likelihood of the measurement}\times\text{prior}
$$

::: tip Example
A sensor reports a wall in 90% of the cases when there is one, and in 20% of the cases when there is none. Before the measurement, both are equally likely. After one report,

$$
p(\text{wall}\mid\text{report})=\frac{0.9\cdot0.5}{0.9\cdot0.5+0.2\cdot0.5}=0.82
$$

Use this as the new prior. A second report gives $0.9\cdot0.82/(0.9\cdot0.82+0.2\cdot0.18)=0.95$.
:::

## Combining two estimates {#fusion}

Now use Bayes' rule for a number with a Gaussian error. The odometry says that the car is at $x_1=5.0$ m, with $\sigma_1=30$ cm. A lidar says $x_2=5.4$ m, with $\sigma_2=20$ cm. Where is the car?

Simply taking the middle would ignore that the lidar is better. Bayes' rule says that we have to multiply the two densities. The exponents add up:

$$
p(x)\propto\exp\left(-\frac{(x-x_1)^2}{2\sigma_1^2}-\frac{(x-x_2)^2}{2\sigma_2^2}\right)
$$

The most likely value has the smallest sum of the two squares. Set its derivative to zero:

$$
\frac{x-x_1}{\sigma_1^2}+\frac{x-x_2}{\sigma_2^2}=0
\quad\Longrightarrow\quad
x=\frac{x_1/\sigma_1^2+x_2/\sigma_2^2}{1/\sigma_1^2+1/\sigma_2^2}
$$

This is an average in which each value counts with the weight $1/\sigma^2$. This weight is also called the **information** of a measurement.

It is useful to write the result as a correction of the first value:

$$
\boxed{\ x=x_1+K(x_2-x_1),\qquad K=\frac{\sigma_1^2}{\sigma_1^2+\sigma_2^2}\ }
\tag{3}
$$

The gain $K$ lies between 0 and 1. If the first value is uncertain, $K$ is close to 1, and we follow the second one. If the second is uncertain, $K$ is close to 0, and we stay where we are.

How certain is the result? The sum of the two exponents is again a quadratic function of $x$, so the result is again a Gaussian. The factor in front of $x^2$ is the sum of the two, which means that information adds:

$$
\frac1{\sigma^2}=\frac1{\sigma_1^2}+\frac1{\sigma_2^2}
\quad\Longrightarrow\quad
\boxed{\ \sigma^2=(1-K)\,\sigma_1^2\ }
\tag{4}
$$

::: tip Example
$K=0.09/(0.09+0.04)=0.69$. The estimate is $5.0+0.69\cdot0.4=5.28$ m, and $\sigma=\sqrt{0.31\cdot0.09}=0.17$ m. This is better than either of the two alone.
:::

<FusionDemo />

The combined curve is always narrower than both others. Even a poor measurement helps a little, as long as we know how poor it is.

Remember equations (2), (3) and (4). Moving makes the spread larger, measuring makes it smaller. The [Kalman filter](../slam/state-estimation) is nothing more than these three equations, written for vectors and repeated again and again.

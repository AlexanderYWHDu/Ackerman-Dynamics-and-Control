# Odometry

<script setup>
import WheelArcFigure from '../.vitepress/demos/WheelArcFigure.vue'
import DriftDemo from '../.vitepress/demos/DriftDemo.vue'
</script>

Close your eyes in a familiar room and take ten steps. You still know roughly where you are, because you have counted the steps and felt the turns. After a hundred steps, you do not.

A car does the same with **odometry**. It measures how far its wheels have turned and how fast it rotates, and adds up the small motions. This is fast and always available. But every error stays in the sum, so the estimate slowly drifts away from the truth.

This page shows how to compute odometry for an Ackermann car, and how fast it drifts. The [next page](./state-estimation) corrects it with other sensors.

## From the wheels to the motion {#distance-and-heading-from-the-wheels}

Encoders count the rotation of the two rear wheels. During a short time, the left wheel rolls the distance $\Delta s_L$ and the right one $\Delta s_R$. How far did the car drive, and how much did it turn?

<WheelArcFigure />

In a turn, both wheels drive arcs about the same center and through the same angle $\Delta\psi$. If the center of the axle has the turning radius $R$, and the wheels are $W_r$ apart, the radii of the wheels are $R-W_r/2$ and $R+W_r/2$. The length of an arc is its radius times its angle:

$$
\Delta s_L=\Big(R-\frac{W_r}2\Big)\Delta\psi,\qquad
\Delta s_R=\Big(R+\frac{W_r}2\Big)\Delta\psi
$$

The center itself drives $\Delta s=R\,\Delta\psi$. Add the two equations to get rid of $W_r$, and subtract them to get rid of $R$:

$$
\boxed{\ \Delta s=\frac{\Delta s_L+\Delta s_R}{2},\qquad
\Delta\psi=\frac{\Delta s_R-\Delta s_L}{W_r}\ }
$$

The distance is the average of the two wheels, and the angle comes from their difference.

::: tip Example
The rear wheels are $W_r=0.2$ m apart. The left wheel rolls 9 cm and the right one 11 cm. The car has driven 10 cm and turned by $0.02/0.2=0.1$ rad, or $5.7°$.

Now suppose the right encoder is wrong by only 1 mm. The angle changes by $0.001/0.2=0.005$ rad, or $0.29°$. This happens again and again, many times per second.
:::

The example shows the weakness. The distance is measured well, but the angle comes from a small difference of two large numbers. Fortunately, there are other sources for it:

| Source | Change of heading | Main errors |
| --- | --- | --- |
| Difference of the rear wheels | $(\Delta s_R-\Delta s_L)/W_r$ | Slip, wheels of different size |
| Steering angle, from the [bicycle model](../modeling/kinematics#bicycle-model) | $\Delta s\tan\delta/L$ | Offset and play of the servo, tire slip |
| Gyroscope | $(\omega_z-b)\,\Delta t$ | A slowly changing bias $b$ |

A gyroscope measures the turning rate $\omega_z$ directly. It does not care about slipping wheels, so most cars use the wheels for the distance and the gyro for the angle. Its weak point is the **bias**: a gyro that stands still shows not exactly zero, but a small value $b$.

## Adding up the steps {#position-update}

Now add the small motion to the last pose. The car starts the step with the heading $\psi_k$ and ends it with $\psi_k+\Delta\psi$. In which direction did it move?

On an arc, the straight line from the start to the end points exactly along the average of the two headings. This was shown for the [exact arc](../modeling/kinematics#exact-solution-over-one-step). The line is a tiny bit shorter than the arc, by the factor $1-\Delta\psi^2/24$, which can be ignored for small steps:

$$
\begin{aligned}
x_{k+1}&=x_k+\Delta s\cos\big(\psi_k+\tfrac{\Delta\psi}{2}\big)\\
y_{k+1}&=y_k+\Delta s\sin\big(\psi_k+\tfrac{\Delta\psi}{2}\big)\\
\psi_{k+1}&=\psi_k+\Delta\psi
\end{aligned}
$$

## How fast odometry drifts {#how-fast-odometry-drifts}

Let the car drive straight ahead with the speed $v$. The gyro makes small errors. How far off is the position after the time $t$?

An error $\tilde\psi$ in the heading moves the computed position sideways:

$$
\dot{\tilde y}=v\sin\tilde\psi\approx v\,\tilde\psi
$$

So we have to integrate twice: from the gyro error to the heading, and from the heading to the position. There are two kinds of gyro errors.

**A constant bias $b$.** The heading error grows evenly, $\tilde\psi=bt$. Integrate again:

$$
\tilde y=\int_0^tv\,b\tau\,d\tau=\tfrac12\,v\,b\,t^2
$$

**Random noise.** The gyro is a little wrong at each moment, sometimes to one side and sometimes to the other. The errors partly cancel, but not completely. Their variances [add up](../background/probability#the-spread-of-a-number), so the variance of the heading grows in proportion to the time, $N^2t$. The number $N$ describes the noise of the gyro. Its unit is rad/$\sqrt{\text s}$. Data sheets often write rad/s/$\sqrt{\text{Hz}}$, which is the same.

::: details The position error from noise
Split the time into short pieces $d\tau$. In each piece, the noise turns the heading by a random angle with the variance $N^2\,d\tau$. A turn at the time $\tau$ stays until the end and moves the car sideways for the remaining time $t-\tau$. Its effect on the position is multiplied by $v(t-\tau)$, and its variance by the square of this. The pieces are independent, so their variances add up:

$$
\sigma_y^2=\int_0^tN^2v^2(t-\tau)^2\,d\tau=\tfrac13N^2v^2t^3
$$
:::

The standard deviation of the position is

$$
\sigma_y=N\,v\,\sqrt{\frac{t^3}{3}}
$$

::: tip Example
A car drives at $v=2$ m/s for 10 s, which is 20 m. A bias of $0.5°$/s, or $0.0087$ rad/s, moves the position by $\tfrac12\cdot2\cdot0.0087\cdot100=0.87$ m. Noise with $N=0.3°/\sqrt{\text s}$ adds a random error of about $0.19$ m.
:::

<DriftDemo />

Both errors grow faster than the distance. Twice the time gives four times the error from the bias, and 2.8 times the error from the noise. Three things follow:

- The **heading** decides. A distance error of 1% is still 1% after 100 m. A heading error keeps moving the car further away.
- It is worth [estimating the bias](./state-estimation#estimating-the-gyro-bias). It is the larger error after a long time, and it can be removed, because it is almost constant.
- No odometry is good enough forever. Sooner or later, the car has to look at something whose position it knows.

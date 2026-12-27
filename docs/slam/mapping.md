# Maps and Localization

<script setup>
import OccupancyDemo from '../.vitepress/demos/OccupancyDemo.vue'
import ParticleDemo from '../.vitepress/demos/ParticleDemo.vue'
</script>

SLAM means building a map and finding your place in it at the same time. Each half is much easier if the other one is already solved. This page looks at the two halves:

- **Mapping:** the poses are known, and we want the map.
- **Localization:** the map is known, and we want the pose.

The [next page](./slam) puts them together.

## Occupancy grids {#occupancy-grid-mapping}

Divide the floor into cells of, for example, 10 cm. For each cell, store the probability $p$ that it is occupied. At the start nothing is known, so $p=0.5$ everywhere.

Each lidar beam says something about the cells it touches. The cell at its end is probably occupied. All cells on the way are probably free, because the beam went through them. But no single beam is certain. It may be a little wrong, or a person was standing there. So we collect the evidence of many beams.

### Adding up evidence {#log-odds}

[Bayes' rule](../background/probability#bayes) tells us how to change $p$ with each new beam. There is a trick that makes this very simple. Instead of the probability, use the **odds**, the ratio of "occupied" to "free":

$$
\text{odds}=\frac{p}{1-p}
$$

An occupied cell that is four times as likely as a free one has the odds 4, which is $p=0.8$. Bayes' rule for "occupied" and for "free" has the same denominator. Divide one by the other, and it cancels. What remains is a multiplication:

$$
\text{new odds}=\text{old odds}\times\frac{p(z\mid\text{occupied})}{p(z\mid\text{free})}
$$

Take the natural logarithm, and the multiplication becomes an addition. So the map stores the **log-odds** of each cell:

$$
l=\log\frac{p}{1-p},\qquad p=\frac{1}{1+e^{-l}}
$$

$l=0$ means unknown, positive values mean occupied, and negative ones mean free. A beam that ends in the cell adds a positive number, and one that passes through adds a negative number:

$$
\boxed{\ l\leftarrow l+l_{hit}\quad\text{or}\quad l\leftarrow l+l_{miss}\ }
$$

::: details The derivation with an inverse sensor model
Usually, the sensor is described the other way around: with $p(m\mid z_t)$, the probability that the cell $m$ is occupied if only the measurement $z_t$ is known. Let $z_{1:t}$ be all measurements up to now, and assume that they are independent for a given state of the cell. Bayes' rule, used twice, gives

$$
p(m\mid z_{1:t})=\frac{p(z_t\mid m)\,p(m\mid z_{1:t-1})}{p(z_t\mid z_{1:t-1})},\qquad
p(z_t\mid m)=\frac{p(m\mid z_t)\,p(z_t)}{p(m)}
$$

Write the same for the free state $\bar m$ and divide. All terms without $m$ cancel:

$$
\frac{p(m\mid z_{1:t})}{p(\bar m\mid z_{1:t})}=
\frac{p(m\mid z_t)}{p(\bar m\mid z_t)}\cdot
\frac{p(m\mid z_{1:t-1})}{p(\bar m\mid z_{1:t-1})}\cdot
\frac{p(\bar m)}{p(m)}
$$

The logarithm gives

$$
l_t=l_{t-1}+\log\frac{p(m\mid z_t)}{1-p(m\mid z_t)}-l_0
$$

where $l_0$ belongs to the probability before the first measurement. For $p=0.5$, it is zero.
:::

::: tip Example
After a hit, a cell is occupied with the probability $0.7$. This gives $l_{hit}=\log(0.7/0.3)=0.85$. After a pass, it is $0.4$, and $l_{miss}=\log(0.4/0.6)=-0.41$.

Three hits add up to $l=2.54$, which is $p=0.93$. One pass in between lowers it to $l=2.14$ and $p=0.89$. The map is not confused by a single wrong beam.
:::

<OccupancyDemo />

The numbers are usually limited, in the demo to $\pm5$. Otherwise a box that has been seen a thousand times would need more than two thousand passes to disappear from the map after someone has moved it.

Now turn on "Use poses that drift". The scans are the same, but the poses come from an odometry that turns $0.9°$ too far in every step. Move the first slider to the end: the walls become blurred and bend away from the true ones. **A map is only as good as its poses.** This is why mapping and localization cannot be separated.

## Localization in a known map {#localization-in-an-existing-map}

Now the other half. The map is finished, and the car is switched on somewhere in the building. Where is it?

A [Kalman filter](./state-estimation) needs a first guess, because it has only one estimate with one ellipse around it. Here we have no guess. The car could be in any room, and several places may look alike. We need a way to follow many possibilities at once.

### The particle filter {#particle-filter}

The idea is to use many guesses. Spread a thousand possible poses over the map, the **particles**. Each one is a small hypothesis: "I am here, and I look in this direction." Then repeat:

1. **Move.** When the car moves, move every particle in the same way. Add a little random noise to each, because the odometry is not exact.
2. **Weigh.** Compute for each particle which scan the lidar would see from there. If this fits the real scan, the particle gets a high weight. If not, it gets a low one.
3. **Resample.** Draw a new set of particles. Those with a high weight are drawn several times, and those with a low weight disappear.

<ParticleDemo />

At step 0, the particles are everywhere. After the first scan, only a few poses are still possible, and after some steps the cloud gathers around the true one. Now try 100 particles. Often none of them is near the true pose. The cloud then gathers at a wrong place, and may even drive into a wall. If no particle is left, the demo starts again with new ones everywhere.

In 100 tries with different random numbers, 100 particles found the car 52 times, 1000 particles 72 times, and 3000 particles 96 times. All failures with 1000 particles ended on exactly the opposite side of the room, because this room looks similar when it is turned by $180°$.

If the pose is known roughly from the start, 100 particles are enough. This is the normal case, and the particles only have to follow the car.

### The weights {#particle-weights}

Which weight is right? By Bayes' rule, the belief after the scan is the belief before it, times the likelihood of the scan. The particles already stand for the belief before, since they were moved with the odometry. So the weight is just the likelihood, times the old weight. The number $(i)$ says which particle is meant:

$$
w^{(i)}\leftarrow w^{(i)}\,p\big(\mathbf z\mid\mathbf x^{(i)}\big)
$$

Then all weights are divided by their sum, so that they add up to 1.

A simple way to compute the likelihood is to draw the scan from the pose of the particle, and look up how far each end point is from the nearest wall. If the distances are small, the scan fits. A table with these distances is computed only once for the map.

::: details Why the motion model does not appear
In general, samples drawn from one distribution can stand for another one if each gets the ratio of the two densities as its weight. This is called importance sampling. We want samples of the belief after the scan, but we draw them from the motion model:

$$
w^{(i)}\propto\frac{p(\mathbf z_t\mid\mathbf x_t^{(i)})\,p(\mathbf x_t^{(i)}\mid\mathbf x_{t-1}^{(i)},\mathbf u_t)}{p(\mathbf x_t^{(i)}\mid\mathbf x_{t-1}^{(i)},\mathbf u_t)}=p(\mathbf z_t\mid\mathbf x_t^{(i)})
$$

The motion model is in both, and cancels.
:::

### When to resample {#resampling}

After some steps without resampling, almost all the weight is on a few particles. The rest are a waste of computing time. The **effective number of particles** measures this:

$$
N_{eff}=\frac{1}{\sum_i(w^{(i)})^2}
$$

If all $N$ weights are $1/N$, the sum is $N\cdot1/N^2$ and $N_{eff}=N$. If one particle has all the weight, $N_{eff}=1$.

A common rule is to resample when $N_{eff}$ falls below $N/2$. More often is not better. Each resampling is a lottery in which good particles can also get lost.

::: info In practice
The standard program for this in ROS is AMCL. It changes the number of particles as needed: many while the car is lost, and few once it knows where it is. Nav2 has motion models for cars with differential and omnidirectional drive, but none for Ackermann steering. Ackermann cars usually use the differential model with good odometry.
:::

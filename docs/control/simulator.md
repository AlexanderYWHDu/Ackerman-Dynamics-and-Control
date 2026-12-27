# Interactive Simulator

<script setup>
import TrackingSim from '../.vitepress/components/TrackingSim.vue'
</script>

The car follows a figure-eight path at constant speed. Change the parameters to compare [Pure Pursuit and Stanley](./tracking).

<TrackingSim />

## Things to try

1. **Corner cutting.** Select Pure Pursuit with no steering lag and increase the lookahead distance. The [derivation](./tracking#why-a-long-lookahead-cuts-corners) predicts an inward offset that grows roughly with $l_d^3$ while $l_d$ is small compared with the turns.
2. **Rear-axle offset.** Select Stanley and compare the two cross-track errors. The front axle stays on the path and the rear axle runs inside by about $L^2/(2R)$.
3. **Pure Pursuit stability limit.** Set the speed to 1 m/s and the steering time constant to 0.50 s. The [limit](./tracking#why-a-short-lookahead-oscillates) is $l_d>v\tau=0.5$ m. At 1.0 m the car stays within about 20 cm of the path. At 0.3 m the oscillation grows until the car swings more than 1 m away.
4. **Stanley stability limit.** Keep the same speed and time constant. The [limit](./tracking#effect-of-steering-lag) is $k<1/(\tau-L/v)=5$ for $k_s=0$. The simulator uses $k_s=0.1$ m/s. This replaces $k/v$ by $k/(k_s+v)$ and raises the limit by the factor $(k_s+v)/v=1.1$, to about 5.5. At $k=2$ the front axle stays within about 12 cm. At $k=9$ it swings almost 1 m away.

The limits are derived for small errors on a straight path. On this curved path, tracking already gets worse as you approach them, and nonlinear effects keep the growing oscillation bounded.

## Model

The simulator uses the [kinematic bicycle model](../modeling/kinematics) with the rear-axle center as reference, integrated with the midpoint rule.

| Parameter | Value |
| --- | --- |
| Wheelbase $L$ | 0.3 m |
| Track width $W$ | 0.2 m |
| Maximum steering angle | 30° |
| Time step | 10 ms |
| Steering servo | First-order lag |

There is **no tire slip** in the model, so results at high speed look better than on a real car.

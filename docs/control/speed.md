# Speed Control

<script setup>
import LoopFigure from '../.vitepress/demos/LoopFigure.vue'
import SpeedDemo from '../.vitepress/demos/SpeedDemo.vue'
</script>

Driving along a path is usually split into two tasks. One controller sets the **motor** so that the car has the right speed. Another one sets the **steering** so that the car stays on the path. This page covers the first task. It is the easier one, because a single state is enough to describe it.

<LoopFigure />

## A model of the motor and the car {#model}

The motor pushes the car forward with a force that depends on the command $u$. We let $u$ run from $-1$ (full reverse) to $1$ (full forward). Two effects work against the motion, and both grow with the speed:

- A spinning motor produces a voltage of its own, the back-EMF, which cancels part of the battery voltage.
- Friction in the drivetrain takes some of the force.

If both are proportional to $v$, Newton's law reads $m\dot v=a\,u-b\,v$ with two positive constants $a$ and $b$. Divide by $b$ and give the two remaining numbers names:

$$
T\dot v+v=K_mu,\qquad T=\frac mb,\qquad K_m=\frac ab
\tag{1}
$$

- $K_m$ is the **gain**. With a constant command, $\dot v$ becomes zero in the end, and then $v=K_mu$. So $K_m$ is the top speed at full command.
- $T$ is the **time constant**. Rewrite (1) without an input as $\dot v=-v/T$. The eigenvalue is $-1/T$, so the car loses 63% of its speed within a time $T$ after the motor is switched off.

You can read both from one experiment. Give a constant command, record the speed, and note the final speed and the time at which 63% of it is reached.

::: tip Example
The motor on this page has $K_m=4$ m/s and $T=0.4$ s. To drive at 1 m/s it needs $u=0.25$.
:::

## Proportional control leaves an error {#why-proportional-control-is-not-enough}

The simplest controller looks at the error $e_v=v_{ref}-v$ and pushes harder when the error is larger:

$$
u=K_pe_v
$$

Suppose that the car has settled at a constant speed. Then $\dot v=0$, and (1) says $v=K_mK_pe_v$. Insert this into $v_{ref}=v+e_v$ and solve for the error:

$$
e_v=\frac{v_{ref}}{1+K_mK_p}
$$

The error gets smaller with a larger $K_p$, but it never becomes zero. The reason is simple. The motor needs a command to keep the car moving, and this controller only produces a command when there is an error.

::: tip Example
With $K_p=0.75$, the example motor has $K_mK_p=3$. For a target of 1 m/s, the car settles at 0.75 m/s, and a quarter of the target speed is missing.
:::

## The integral term removes it {#integral-term}

What we need is a command that stays even when the error is gone. Add up the error over time, and use the sum as a second part of the command:

$$
u=K_pe_v+I,\qquad \dot I=K_ie_v
$$

As long as the car is too slow, $I$ grows and pushes harder. It stops changing only when $e_v=0$. So if the loop settles at all, it settles without an error. This works for any constant disturbance, such as a slope, although the controller knows nothing about the slope.

### Choosing the gains {#choosing-the-pi-gains}

The integral is a second state, so the loop is now a second-order system, and it can oscillate. To see how it behaves, insert the controller into (1) with a constant $v_{ref}$:

$$
T\dot v+v=K_mK_p(v_{ref}-v)+K_mI
$$

Differentiate once. The constant $v_{ref}$ drops out of the first term, and $\dot I=K_i(v_{ref}-v)$:

$$
T\ddot v+\dot v=-K_mK_p\dot v+K_mK_i(v_{ref}-v)
$$

Sort the terms and divide by $T$:

$$
\ddot v+\underbrace{\frac{1+K_mK_p}{T}}_{2\zeta\omega_n}\dot v+\underbrace{\frac{K_mK_i}{T}}_{\omega_n^2}\,v=\frac{K_mK_i}{T}\,v_{ref}
\tag{2}
$$

This has the standard second-order form from [linear systems](../background/linear-systems#feedback). You choose the natural frequency $\omega_n$, which sets how fast the loop reacts, and the damping ratio $\zeta$, which sets how much it oscillates. The gains follow:

$$
\boxed{\ K_p=\frac{2\zeta\omega_nT-1}{K_m},\qquad K_i=\frac{\omega_n^2T}{K_m}\ }
$$

::: tip Example
Choose $\zeta=1$ and $\omega_n=5$ rad/s for the example motor. Then $K_p=(2\cdot5\cdot0.4-1)/4=0.75$ and $K_i=25\cdot0.4/4=2.5$. Both eigenvalues are $-5$, so the response is about twice as fast as the motor alone, whose eigenvalue is $-1/0.4=-2.5$.
:::

Try these gains first. Then set $K_i$ to zero to see the remaining error, or raise it to see the oscillation.

<SpeedDemo />

### Why it overshoots a little

With $\zeta=1$ the loop should not oscillate, and yet the speed rises 2.5% above the target before it settles. The cause is not the eigenvalues. When the target jumps, the proportional term reacts at once, while the integral still adds up the error during the whole rise. At the moment when the speed reaches the target, the sum is a little too large, and only a negative error can reduce it again.

If this disturbs you, let the proportional term act on the measured speed alone:

$$
u=-K_pv+I
$$

If you repeat the derivation, you find exactly equation (2) again, because a constant $K_pv_{ref}$ disappears when you differentiate. So the eigenvalues stay the same. Only the start is different. Before, the command jumped to $K_pv_{ref}$ together with the target, and the car started with the acceleration $K_mK_pv_{ref}/T$. Now it starts with zero acceleration. The overshoot disappears for $\zeta\ge1$, but the car takes longer to pick up speed.

## Practical details

### The motor has a limit: integrator windup {#windup}

The command cannot exceed 1. In the demo, choose the first gains again and a target of 3 m/s. The controller asks for more than the motor can give. The error shrinks only slowly, and during all this time the integral keeps growing, although a larger command has no effect. This is called **windup**. When the car finally reaches the target, the integral is far too large. The speed overshoots by 19%, and the car needs 1.7 s until it stays within 2% of the target.

The remedy is to reduce the integral by the part of the command that has no effect. Let $u_{sat}$ be the command after the limit:

$$
\dot I=K_ie_v+k_{aw}(u_{sat}-u)
$$

Without saturation, the second term is zero. With saturation, it works against the growth of the integral. A good start is $k_{aw}=K_i/K_p$. Insert $u=K_pe_v+I$, and the error cancels:

$$
\dot I=k_{aw}(u_{sat}-I)
$$

While the command is saturated, the integral now moves toward the limit but never past it. Switch on anti-windup in the demo: the overshoot drops to 2%, and the car stays within 2% after 0.6 s.

### Feedforward

A model lets you compute a good command before any error occurs. Solve (1) for $u$ and insert the speed you want:

$$
u_{ff}=\frac{v_{ref}+T\dot v_{ref}}{K_m}
$$

Then use $u=u_{ff}+K_pe_v+I$. The feedforward does most of the work, and the feedback only corrects the errors of the model. This is most useful when the target changes all the time, as it does on a race track.

### Do you need a derivative term?

A PID controller also has a term $K_d\dot e_v$. Here it adds little. The system has two states, $v$ and $I$, and the two gains $K_p$ and $K_i$ already place both eigenvalues wherever you like. The derivative would mostly amplify noise. If the measured speed jumps by 0.02 m/s from one sample to the next, and the samples are 10 ms apart, its derivative jumps by 2 m/s².

### In code

```python
class SpeedController:
    def __init__(self, Kp, Ki, dt, limit=1.0):
        self.Kp, self.Ki, self.dt, self.limit = Kp, Ki, dt, limit
        self.integral = 0.0

    def update(self, target, speed, feedforward=0.0):
        error = target - speed
        wanted = feedforward + self.Kp * error + self.integral
        command = max(-self.limit, min(self.limit, wanted))
        unwind = self.Ki / self.Kp
        self.integral += self.dt * (self.Ki * error + unwind * (command - wanted))
        return command
```

With the speed under control, the next page turns to the [steering](./tracking).

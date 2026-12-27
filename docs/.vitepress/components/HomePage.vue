<script setup>
import { onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import ChapterFigure from './ChapterFigure.vue'
import SlamHero from './SlamHero.vue'

const playing = ref(true)
onMounted(() => { playing.value = !window.matchMedia('(prefers-reduced-motion: reduce)').matches })

const CHAPTERS = [
  {
    id: 'modeling', name: 'Modeling', figure: 'steering',
    caption: 'In a turn without slip, the axes of all four wheels meet in one point.',
    text: 'Steering geometry, the bicycle model, tire slip and understeer.',
    links: [['Kinematics', '/modeling/kinematics'], ['Dynamics', '/modeling/dynamics']]
  },
  {
    id: 'control', name: 'Control', figure: 'tracking',
    caption: 'Pure Pursuit steers toward a point on the path ahead.',
    text: 'PID, Pure Pursuit, Stanley, LQR and MPC, with their stability limits.',
    links: [['Speed', '/control/speed'], ['Steering', '/control/tracking'], ['LQR', '/control/optimal'], ['MPC', '/control/mpc'], ['Simulator', '/control/simulator']]
  },
  {
    id: 'planning', name: 'Planning', figure: 'planning',
    caption: 'Hybrid A* searches with arcs that the car can drive.',
    text: 'Dubins, Reeds–Shepp, Hybrid A*, Frenet frames and speed profiles.',
    links: [['Shortest paths', '/planning/'], ['Obstacles', '/planning/search'], ['Lanes and speed', '/planning/trajectory']]
  },
  {
    id: 'slam', name: 'SLAM', figure: 'matching',
    caption: 'Scan matching moves one lidar scan until it fits the other.',
    text: 'Odometry, the EKF, scan matching and pose graph optimization.',
    links: [['Odometry', '/slam/odometry'], ['Kalman filter', '/slam/state-estimation'], ['SLAM', '/slam/slam']]
  }
]
</script>

<template>
  <div class="home">
    <h1 class="visually-hidden">Ackermann Car Notes</h1>
    <SlamHero />
    <div class="intro">
      <p>From steering geometry to SLAM, derived step by step.</p>
      <div class="actions">
        <a class="button strong" :href="withBase('/game')">Race your code</a>
        <a class="button" :href="withBase('/modeling/kinematics')">Start with kinematics</a>
      </div>
    </div>

    <div class="plan">
      <section v-for="chapter in CHAPTERS" :key="chapter.id" :class="['room', chapter.id]">
        <ChapterFigure :kind="chapter.figure" :label="chapter.caption" :playing="playing" />
        <p class="caption">{{ chapter.caption }}</p>
        <h2>{{ chapter.name }}</h2>
        <p>{{ chapter.text }}</p>
        <ul>
          <li v-for="[name, link] in chapter.links" :key="link"><a :href="withBase(link)">{{ name }}</a></li>
        </ul>
      </section>
    </div>
    <div class="motion"><button type="button" @click="playing = !playing">{{ playing ? 'Pause the figures' : 'Play the figures' }}</button></div>
  </div>
</template>

<style scoped>
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.intro { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; max-width: 1200px; margin: 0 auto; padding: 28px 24px 56px; }
.intro p { flex: 1 1 420px; font-family: var(--font-heading); font-size: clamp(26px, 3vw, 38px); font-weight: 600; line-height: 1.15; text-wrap: balance; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.button { padding: 8px 20px; border: 2px solid var(--vp-c-text-1); border-radius: 4px; font-family: var(--font-heading); font-size: 20px; font-weight: 600; line-height: 28px; }
.button:hover { background: var(--vp-c-text-1); color: var(--vp-c-bg); }
.button.strong { border-color: var(--vp-button-brand-bg); background: var(--vp-button-brand-bg); color: var(--vp-button-brand-text); }
.button.strong:hover { border-color: var(--vp-button-brand-hover-bg); background: var(--vp-button-brand-hover-bg); }

/* A floor plan: four rooms that share their walls, with a door in each inner wall */
.plan { --wall: 6px; position: relative; display: grid; grid-template-columns: 7fr 5fr; width: calc(100% - 48px); max-width: 1200px; margin: 0 auto; border: var(--wall) solid var(--map-wall); background: var(--map-wall); gap: var(--wall); }
.room { position: relative; padding: 20px 28px 28px; background: var(--map-free); }
/* The doors reach 1px into both rooms, so that no hairline of the wall is left at fractional zoom levels */
.room:not(.slam)::after { position: absolute; z-index: 1; background: var(--map-free); content: ''; }
.modeling::after, .planning::after { top: calc(50% - 40px); right: calc(-1px - var(--wall)); width: calc(var(--wall) + 2px); height: 80px; }
.control::after { bottom: calc(-1px - var(--wall)); left: calc(50% - 40px); width: 80px; height: calc(var(--wall) + 2px); }

.caption { margin-top: 8px; color: var(--map-muted); font-size: 14px; line-height: 20px; }
h2 { margin-top: 20px; font-family: var(--font-heading); font-size: 34px; font-weight: 600; line-height: 1.1; }
h2 + p { margin-top: 6px; line-height: 24px; }
ul { display: flex; flex-wrap: wrap; gap: 4px 20px; margin-top: 12px; }
li a { color: var(--vp-c-brand-1); font-weight: 500; text-decoration: underline; text-underline-offset: 3px; }
li a:hover { color: var(--map-wall); }

.motion { max-width: 1200px; margin: 0 auto; padding: 12px 24px 64px; text-align: right; }
.motion button { color: var(--vp-c-text-2); font-size: 14px; text-decoration: underline; text-underline-offset: 3px; }
a:focus-visible, button:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }

@media (max-width: 767px) {
  .plan { grid-template-columns: minmax(0, 1fr); width: calc(100% - 32px); }
  .modeling::after, .planning::after { top: auto; right: auto; bottom: calc(-1px - var(--wall)); left: calc(50% - 40px); width: 80px; height: calc(var(--wall) + 2px); }
  .room { padding: 16px 18px 24px; }
  .intro { padding: 24px 16px 40px; }
  .button { padding: 6px 14px; font-size: 18px; }
}
</style>

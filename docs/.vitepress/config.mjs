import { defineConfig } from 'vitepress'
import { miniSearch } from './search.js'

export default defineConfig({
  lang: 'en-US',
  title: 'Ackermann Car Notes',
  description: 'Dynamics, control, planning and SLAM for Ackermann-steered cars, with full derivations',
  cleanUrls: true,
  markdown: { math: true },
  themeConfig: {
    nav: [
      { text: 'Modeling', link: '/modeling/kinematics', activeMatch: '/modeling/' },
      { text: 'Control', link: '/control/tracking', activeMatch: '/control/' },
      { text: 'Planning', link: '/planning/', activeMatch: '/planning/' },
      { text: 'SLAM', link: '/slam/state-estimation', activeMatch: '/slam/' },
      { text: 'Game', link: '/game' }
    ],
    sidebar: [
      { text: 'Modeling', items: [
        { text: 'Kinematics', link: '/modeling/kinematics' },
        { text: 'Dynamics', link: '/modeling/dynamics' }
      ] },
      { text: 'Control', items: [
        { text: 'Geometric Tracking and PID', link: '/control/tracking' },
        { text: 'LQR and MPC', link: '/control/optimal' },
        { text: 'Interactive Simulator', link: '/control/simulator' }
      ] },
      { text: 'Planning', items: [{ text: 'Path Planning', link: '/planning/' }] },
      { text: 'Localization and SLAM', items: [
        { text: 'Odometry and State Estimation', link: '/slam/state-estimation' },
        { text: 'SLAM', link: '/slam/slam' }
      ] },
      { text: 'Appendix', items: [
        { text: 'Notation', link: '/reference/notation' },
        { text: 'References', link: '/reference/resources' }
      ] }
    ],
    search: { provider: 'local', options: { miniSearch } },
    outline: { level: [2, 3] }
  }
})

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
      { text: 'Control', link: '/control/speed', activeMatch: '/control/' },
      { text: 'Planning', link: '/planning/', activeMatch: '/planning/' },
      { text: 'SLAM', link: '/slam/odometry', activeMatch: '/slam/' },
      { text: 'Game', link: '/game' }
    ],
    sidebar: [
      { text: 'Background', items: [
        { text: 'Linear Systems', link: '/background/linear-systems' },
        { text: 'Probability', link: '/background/probability' },
        { text: 'Least Squares', link: '/background/least-squares' }
      ] },
      { text: 'Modeling', items: [
        { text: 'Kinematics', link: '/modeling/kinematics' },
        { text: 'Dynamics', link: '/modeling/dynamics' }
      ] },
      { text: 'Control', items: [
        { text: 'Speed Control', link: '/control/speed' },
        { text: 'Geometric Steering', link: '/control/tracking' },
        { text: 'LQR', link: '/control/optimal' },
        { text: 'MPC', link: '/control/mpc' },
        { text: 'Interactive Simulator', link: '/control/simulator' }
      ] },
      { text: 'Planning', items: [
        { text: 'Shortest Paths', link: '/planning/' },
        { text: 'Search Around Obstacles', link: '/planning/search' },
        { text: 'Lanes and Speed', link: '/planning/trajectory' }
      ] },
      { text: 'Localization and SLAM', items: [
        { text: 'Odometry', link: '/slam/odometry' },
        { text: 'Kalman Filter', link: '/slam/state-estimation' },
        { text: 'Scan Matching', link: '/slam/scan-matching' },
        { text: 'Maps and Localization', link: '/slam/mapping' },
        { text: 'SLAM', link: '/slam/slam' }
      ] },
      { text: 'Appendix', items: [
        { text: 'Notation', link: '/reference/notation' },
        { text: 'References', link: '/reference/resources' }
      ] }
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/AlexanderYWHDu/Ackerman-Dynamics-and-Control' }],
    search: { provider: 'local', options: { miniSearch } },
    outline: { level: [2, 3] }
  }
})

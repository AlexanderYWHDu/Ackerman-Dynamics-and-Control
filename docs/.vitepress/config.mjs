import { defineConfig } from 'vitepress'
import { miniSearch } from './search.js'

export default defineConfig({
  lang: 'zh-CN',
  title: '阿克曼小车笔记',
  description: '阿克曼小车的动力学、控制、规划与 SLAM',
  markdown: { math: true },
  themeConfig: {
    nav: [
      { text: '建模', link: '/modeling/kinematics', activeMatch: '/modeling/' },
      { text: '控制', link: '/control/tracking', activeMatch: '/control/' },
      { text: '规划', link: '/planning/', activeMatch: '/planning/' },
      { text: 'SLAM', link: '/slam/state-estimation', activeMatch: '/slam/' }
    ],
    sidebar: [
      { text: '建模', items: [
        { text: '运动学', link: '/modeling/kinematics' },
        { text: '动力学', link: '/modeling/dynamics' }
      ] },
      { text: '控制', items: [
        { text: '几何跟踪与 PID', link: '/control/tracking' },
        { text: 'LQR 与 MPC', link: '/control/optimal' },
        { text: '交互仿真', link: '/control/simulator' }
      ] },
      { text: '规划', items: [{ text: '路径规划', link: '/planning/' }] },
      { text: '定位与 SLAM', items: [
        { text: '里程计与状态估计', link: '/slam/state-estimation' },
        { text: 'SLAM', link: '/slam/slam' }
      ] },
      { text: '附录', items: [
        { text: '符号约定', link: '/reference/notation' },
        { text: '参考资料', link: '/reference/resources' }
      ] }
    ],
    search: { provider: 'local', options: { miniSearch, translations: {
      button: { buttonText: '搜索', buttonAriaLabel: '搜索' },
      modal: {
        noResultsText: '没有找到结果', resetButtonTitle: '清除',
        footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' }
      }
    } } },
    outline: { label: '本页目录', level: [2, 3] },
    docFooter: { prev: '上一篇', next: '下一篇' },
    darkModeSwitchLabel: '外观', sidebarMenuLabel: '目录', returnToTopLabel: '回到顶部'
  }
})

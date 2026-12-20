// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import './style.css'
import BlogPosts from './components/BlogPosts.vue'
import ArticleTrust from './components/ArticleTrust.vue'
import HomeApproval from './components/HomeApproval.vue'
import SiteFooter from './components/SiteFooter.vue'
import { trackConsoleSource } from './console-offer.mjs'

export default {
  extends: DefaultTheme,
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      'home-hero-image': () => h(HomeApproval),
      'doc-before': () => h(ArticleTrust),
      'layout-bottom': () => h(SiteFooter),
    })
  },
  enhanceApp({ app, router }) {
    app.component('BlogPosts', BlogPosts)
    if (!import.meta.env.SSR) {
      app.provide('consoleVisitSource', trackConsoleSource(router, window))
    }
  }
} satisfies Theme

// https://vitepress.dev/guide/custom-theme
import { h } from 'vue'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import './style.css'
import BlogPosts from './components/BlogPosts.vue'
import ArticleTrust from './components/ArticleTrust.vue'
import HomeApproval from './components/HomeApproval.vue'
import SiteFooter from './components/SiteFooter.vue'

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
      // Search excerpt apps mount pages without the site router. A support
      // preview must never open a session or process a private URL fragment.
      app.provide('supportRouter', router)
      // VitePress intercepts clicks before its initial router.go() has loaded
      // the component. A second go() would hydrate the original HTML with
      // the wrong page. Let the browser load the destination in that gap.
      let initialLoadStarted = false
      router.onBeforeRouteChange = to => {
        if (initialLoadStarted && !router.route.component) {
          window.location.assign(window.location.origin + to)
          return false
        }
        initialLoadStarted = true
      }
    }
  }
} satisfies Theme

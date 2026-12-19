<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const ko = computed(() => lang.value === 'ko')
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__inner">
      <div class="site-footer__about">
        <span>© 2026 Nestarc</span>
        <p>{{ ko
          ? '문서 사이트에는 MIT 라이선스가 적용됩니다. 패키지별 라이선스를 확인하세요.'
          : 'The documentation site uses the MIT License. Check each package for its license.' }}</p>
      </div>
      <nav class="site-footer__links" :aria-label="ko ? '고객 지원 및 사이트 정책' : 'Support and site policies'">
        <a :href="ko ? '/ko/support/' : '/support/'">{{ ko ? '고객 지원' : 'Support' }}</a>
        <a :href="ko ? '/ko/terms' : '/terms'">{{ ko ? '이용약관' : 'Terms of Use' }}</a>
        <a class="privacy" :href="ko ? '/ko/privacy' : '/privacy'">{{ ko ? '개인정보처리방침' : 'Privacy Policy' }}</a>
      </nav>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  /* Sit above the fixed document outline when a reader reaches the footer. */
  position: relative;
  z-index: var(--vp-z-index-footer);
  border-top: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  padding: 24px;
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.6;
}
.site-footer__inner {
  margin: 0 auto;
  max-width: 1152px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}
.site-footer__about { text-wrap: pretty; word-break: keep-all; }
.site-footer__about span { color: var(--vp-c-text-1); font-weight: 600; }
.site-footer__about p { margin: 4px 0 0; font-size: 13px; }
.site-footer__links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  column-gap: 24px;
  flex-shrink: 0;
}
.site-footer__links a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  font-weight: 500;
  text-underline-offset: 4px;
}
.site-footer__links .privacy { color: var(--vp-c-text-1); font-weight: 700; }
.site-footer__links a:is(:hover, :focus-visible) { color: var(--vp-c-text-1); text-decoration: underline; }
.site-footer__links a:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }
@media (min-width: 960px) {
  .VPContent.has-sidebar ~ .site-footer {
    margin-inline-start: calc(var(--vp-sidebar-width) + max(0px, (100vw - var(--vp-layout-max-width)) / 2));
    padding-inline-end: calc(24px + max(0px, (100vw - var(--vp-layout-max-width)) / 2));
  }
}
@media (max-width: 759px) {
  .site-footer { padding: 16px 20px 24px; }
  .site-footer__inner { flex-direction: column-reverse; gap: 8px; text-align: center; }
  .site-footer__links { column-gap: 16px; }
}
</style>

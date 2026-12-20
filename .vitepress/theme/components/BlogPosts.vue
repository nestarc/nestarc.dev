<script setup>
import { computed } from 'vue'
import { useData } from 'vitepress'
import { data } from '../../../blog/posts.data'

const props = defineProps({ featured: Boolean })
const { lang } = useData()

// Keep the English archive available in Korean, using the translation when present.
const translated = new Set(data.filter(post => post.url.startsWith('/ko/')).map(post => post.url.slice(3)))
const posts = computed(() => data.filter(post => {
  if ((post.frontmatter.featured === true) !== props.featured) return false
  return lang.value === 'ko' ? !translated.has(post.url) : post.url.startsWith('/blog/')
}))

function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString(lang.value === 'ko' ? 'ko-KR' : 'en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
</script>

<template>
  <div class="blog-posts">
    <article v-for="post of posts" :key="post.url" class="blog-post">
      <h3>
        <a :href="post.url" :lang="post.url.startsWith('/ko/') ? 'ko' : 'en'">{{ post.frontmatter.title }}</a>
      </h3>
      <div class="blog-post-meta">
        <time :datetime="post.frontmatter.date">{{ formatDate(post.frontmatter.date) }}</time>
        <span v-if="post.frontmatter.author"> &middot; {{ post.frontmatter.author }}</span>
      </div>
      <p v-if="post.frontmatter.description" class="blog-post-desc" :lang="post.url.startsWith('/ko/') ? 'ko' : 'en'">
        {{ post.frontmatter.description }}
      </p>
    </article>
  </div>
</template>

<style scoped>
.blog-posts {
  max-width: 640px;
}

.blog-post {
  padding: 24px 0;
}

.blog-post + .blog-post {
  border-top: 1px solid var(--vp-c-divider);
}

.blog-post:last-child {
  padding-bottom: 0;
}

.blog-post h3 {
  margin: 0 0 8px;
  font-size: 1.25rem;
  font-weight: 600;
}

.blog-post h3 a {
  color: var(--vp-c-text-1);
  text-decoration: none;
}

.blog-post h3 a:hover {
  color: var(--vp-c-brand-1);
}

.blog-post-meta {
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
  margin-bottom: 8px;
}

.blog-post-desc {
  margin: 0;
  color: var(--vp-c-text-2);
  line-height: 1.6;
}
</style>

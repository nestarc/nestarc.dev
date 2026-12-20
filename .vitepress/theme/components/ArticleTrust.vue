<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { frontmatter, lang, page } = useData()
const ko = computed(() => lang.value === 'ko')

const isTechnicalArticle = computed(() =>
  /^(?:ko\/)?blog\/(?!index\.md$)[^/]+\.md$/.test(page.value.relativePath),
)

const reviewedDate = computed(() => {
  const value = frontmatter.value.reviewed

  if (!value)
    return null

  const date = value instanceof Date ? value : new Date(String(value))

  if (Number.isNaN(date.getTime()))
    return { datetime: undefined, label: String(value) }

  return {
    datetime: date.toISOString().slice(0, 10),
    label: new Intl.DateTimeFormat(ko.value ? 'ko-KR' : 'en-US', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
      year: 'numeric',
    }).format(date),
  }
})
</script>

<template>
  <div
    v-if="isTechnicalArticle"
    class="article-trust"
    :aria-label="ko ? '글 검토 정보' : 'Article review information'"
  >
    <div class="article-trust__summary">
      <span v-if="frontmatter.author">{{ ko ? '글쓴이' : 'By' }} {{ frontmatter.author }}</span>
      <time
        v-if="reviewedDate"
        :datetime="reviewedDate.datetime"
      >
        {{ ko ? '최종 검토' : 'Updated' }} {{ reviewedDate.label }}
      </time>
    </div>
    <details
      v-if="frontmatter.versionScope"
      class="article-trust__compatibility"
    >
      <summary>{{ ko ? '적용 버전' : 'Compatibility' }}</summary>
      <p>{{ frontmatter.versionScope }}</p>
    </details>
  </div>
</template>

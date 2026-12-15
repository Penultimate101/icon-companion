import { ref, watch } from 'vue'

export const THEMES = [
  { id: 'paper', name: 'Paper (light)' },
  { id: 'slate', name: 'Slate (dark)' },
  { id: 'dusk', name: 'Dusk (dark, warm)' },
]
const KEY = 'icon-companion.theme'
const saved = localStorage.getItem(KEY)
export const theme = ref(THEMES.some((t) => t.id === saved) ? saved : 'paper')
function apply(t) {
  document.documentElement.dataset.theme = t
}
apply(theme.value)
watch(theme, (t) => {
  localStorage.setItem(KEY, t)
  apply(t)
})

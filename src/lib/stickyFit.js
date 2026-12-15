// v-sticky-fit: a sticky side panel that never hides its own bottom.
// Short panels stick under the top bar. Tall panels scroll with the page until
// their bottom is in view, and scroll back down as you scroll up, so every part
// is reachable. Pass a value (for example the selected item's name) and the
// panel snaps back to show its top whenever that value changes.
const GAP = 16

function topBar() {
  const bar = document.querySelector('.topbar')
  return (bar ? bar.offsetHeight : 56) + 10
}

function setup(el) {
  let last = window.scrollY
  const update = (reset) => {
    if (getComputedStyle(el).position !== 'sticky') return
    const TOP = topBar()
    const h = el.offsetHeight
    const minTop = Math.min(TOP, window.innerHeight - h - GAP)
    const delta = window.scrollY - last
    last = window.scrollY
    if (minTop === TOP || reset === true) {
      el.style.top = TOP + 'px'
      return
    }
    const cur = parseFloat(el.style.top) || TOP
    const rectTop = el.getBoundingClientRect().top
    const next = rectTop > cur + 1 ? rectTop : cur - delta
    el.style.top = Math.max(minTop, Math.min(TOP, next)) + 'px'
  }
  const onScroll = () => update(false)
  const ro = new ResizeObserver(() => update(false))
  ro.observe(el)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  el._stickyFit = { update, ro, onScroll }
  update(true)
}

export default {
  mounted(el) {
    setup(el)
  },
  updated(el, binding) {
    if (binding.value !== binding.oldValue) {
      el._stickyFit?.update(true)
    }
  },
  unmounted(el) {
    const s = el._stickyFit
    if (!s) return
    s.ro.disconnect()
    window.removeEventListener('scroll', s.onScroll)
    window.removeEventListener('resize', s.onScroll)
  },
}

import { createRoot, type Root } from 'react-dom/client'
import Demo from './components/Demo'
import Album from './components/Album'

/**
 * 组件登记表：name 就是页面里 data-widget 的值
 * 加了新组件就在这里加一行
 */
const registry: Record<string, React.ComponentType<any>> = {
  demo: Demo,
  album: Album,
}

declare global {
  interface Window {
    Widgets?: { mount: (el: HTMLElement) => boolean; registry: typeof registry }
  }
}

const roots = new WeakMap<HTMLElement, Root>()

export function mount(el: HTMLElement): boolean {
  const name = el.dataset.widget || ''
  const C = registry[name]
  if (!C) {
    console.warn('[widgets] 未登记的组件:', name)
    return false
  }
  let props: any = {}
  if (el.dataset.props) {
    try {
      props = JSON.parse(el.dataset.props)
    } catch {
      console.warn('[widgets] data-props 不是合法 JSON:', el.dataset.props)
    }
  }
  const root = createRoot(el)
  roots.set(el, root)
  root.render(<C {...props} />)
  return true
}

function boot() {
  const list = document.querySelectorAll<HTMLElement>('[data-widget]')
  console.log('[widgets] boot, found', list.length)
  list.forEach((el) => {
    if (el.dataset.widgetMounted === '1') return
    try {
      if (mount(el)) el.dataset.widgetMounted = '1'
    } catch (err) {
      // 单个组件炸了不影响整页
      console.warn('[widgets] 挂载失败:', err)
    }
  })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot)
} else {
  boot()
}

window.Widgets = { mount, registry }

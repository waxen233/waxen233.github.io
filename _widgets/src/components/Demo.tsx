// 演示组件：证明「打包 → 挂载」这条链路通了。
// 真要用 React Bits 的组件时，把文件放进 components/，再在 src/index.tsx 的 registry 里登记一行即可。
export default function Demo({ text = 'Widgets 通了' }: { text?: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '28px 34px',
        borderRadius: 18,
        color: '#fff',
        fontWeight: 600,
        letterSpacing: '.02em',
        background: 'linear-gradient(135deg,#ee92ad,#c95a7f)',
        boxShadow: '0 12px 36px rgba(44,32,38,.22)',
        transition: 'transform .35s cubic-bezier(.22,.61,.36,1), box-shadow .35s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px) scale(1.03)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'none'
      }}
    >
      {text}
    </div>
  )
}

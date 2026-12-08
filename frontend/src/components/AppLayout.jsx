import Header from './Header'
import pageWidth from './pageWidth'

// The frame every main screen shares: the header, then the page's own content.
function AppLayout({ search, children }) {
  return (
    <div className="selection:bg-brand selection:text-white">
      <Header>{search}</Header>
      <main className={`${pageWidth} py-10`}>{children}</main>
    </div>
  )
}

export default AppLayout

// The seller's picture, or their first letter when they have none.
function SellerAvatar({ seller, className = 'size-12 text-xl' }) {
  if (seller.avatar_url) {
    return <img src={seller.avatar_url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  }

  return (
    <span aria-hidden="true" className={`${className} flex shrink-0 items-center justify-center rounded-full bg-brand font-semibold text-white`}>
      {seller.name.charAt(0).toUpperCase()}
    </span>
  )
}

export default SellerAvatar

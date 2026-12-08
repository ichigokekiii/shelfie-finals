import { sampleCategories } from '../../sample/categories'

const tabs = [{ id: 0, name: 'All', slug: 'all' }, ...sampleCategories]

function CategoryTabs({ selected, onSelect }) {
  return (
    // The negative margin pulls the tabs up to sit right under the header.
    <div className="relative -mt-10 border-b border-line">
      {/* The row scrolls inside itself on narrow screens, so the page never gets wider. */}
      <div role="group" aria-label="Category" className="-mx-1 flex gap-4 overflow-x-auto pt-2 pr-10 sm:gap-7 md:pr-0">
        {tabs.map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={category.slug === selected}
            onClick={() => onSelect(category.slug)}
            className="min-h-12 min-w-11 shrink-0 cursor-pointer border-b-4 border-transparent px-1 text-left font-serif text-lg text-muted hover:text-ink focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand aria-pressed:border-brand aria-pressed:text-ink sm:text-xl"
          >
            {category.name}
          </button>
        ))}
      </div>
      {/* Below tablet width the tabs overflow, and the fade hints that there are more. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-paper to-transparent md:hidden" />
    </div>
  )
}

export default CategoryTabs

import Button from '../Button'

// The count and the Next button. SelectItems decides where this bar sits.
function SelectorBar({ count, total, onNext }) {
  return (
    <div className="flex items-center justify-between gap-4 md:block">
      <div aria-live="polite" className="min-w-0">
        <p className="font-serif text-xl tabular-nums md:text-2xl">
          {count} of {total} selected
        </p>
        {count === 0 && (
          <p id="next-reason" className="text-sm text-muted">
            Pick at least one item to continue.
          </p>
        )}
      </div>
      <Button
        disabled={count === 0}
        aria-describedby={count === 0 ? 'next-reason' : undefined}
        onClick={onNext}
        className="shrink-0 text-lg md:mt-3 md:w-full"
      >
        Next
      </Button>
    </div>
  )
}

export default SelectorBar

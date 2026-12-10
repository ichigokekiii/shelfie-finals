import { useEffect, useState } from 'react'
import Button from '../Button'
import SelectorBar from './SelectorBar'
import SelectorChecklist from './SelectorChecklist'
import SelectorHeader from './SelectorHeader'
import SelectorLinks from './SelectorLinks'
import SelectorPhoto from './SelectorPhoto'
import useSelection from './useSelection'

// Step 1: the photo leads. Tap an outline to pick it, or draw a box the detector missed.
// The checklist sits below as the backup, and the count and Next stay pinned to the bottom
// of the phone screen.
function SelectItems({ upload, initialSelectedIds, initialDrawn, startDrawing = false, onNext, onChooseAnother }) {
  const selection = useSelection(upload.candidates, initialSelectedIds, initialDrawn)
  const [isDrawing, setIsDrawing] = useState(startDrawing)

  // After a keyboard box is kept, the drawing layer disappears and takes the focus with it.
  // This sends the focus to the new checkbox, so a keyboard user does not start at the top.
  const [focusId, setFocusId] = useState(null)

  useEffect(() => {
    if (focusId) {
      document.getElementById(`select-${focusId}`)?.focus()
      setFocusId(null)
    }
  }, [focusId])

  function handleAddBox(box, options) {
    const id = selection.addDrawn(box)
    setIsDrawing(false)
    if (options?.byKeyboard) {
      setFocusId(id)
    }
  }

  return (
    <>
      <SelectorHeader />
      <p className="mt-4 rounded-lg bg-brand/10 px-3 py-2 text-sm md:hidden">
        Tap an outline on the photo to pick or drop an item.
      </p>

      <div className="mt-4 md:flex md:items-start md:gap-6 lg:gap-8">
        <SelectorPhoto upload={upload} selection={selection} isDrawing={isDrawing} onAddBox={handleAddBox} />

        {/* "contents" removes this box on phones, so the bottom bar can stick while the photo
            is on screen. From tablet width up it is the sticky right column. */}
        <div className="contents md:sticky md:top-4 md:block md:min-w-72 md:flex-1 lg:min-w-88">
          <div className="mt-6 md:mt-0 md:max-h-[40svh] md:overflow-y-auto">
            <SelectorChecklist candidates={selection.candidates} selection={selection} />
          </div>

          <div className="border-t border-line pt-2 pb-2">
            <Button
              variant="secondary"
              aria-describedby="draw-note"
              onClick={() => setIsDrawing(!isDrawing)}
            >
              {isDrawing ? 'Stop drawing' : 'Add a box by hand'}
            </Button>
            <p id="draw-note" className="text-sm text-muted">
              {isDrawing
                ? 'Drag on the photo around the item. With a keyboard, click the photo area, press Enter, then use the arrow keys.'
                : 'Missing an item? Draw a box around it.'}
            </p>
          </div>

          <div data-sell-selector-bar className="sticky bottom-0 -mx-4 mt-3 border-t border-ink bg-paper px-4 py-3 sm:-mx-6 sm:px-6 md:static md:mx-0 md:px-0">
            <SelectorBar
              count={selection.selectedIds.length}
              total={selection.candidates.length}
              onNext={() =>
                onNext(
                  selection.selectedIds,
                  selection.drawn,
                )
              }
            />
          </div>
          <SelectorLinks onChooseAnother={onChooseAnother} />
        </div>
      </div>
    </>
  )
}

export default SelectItems

import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { detectItems, getUpload, uploadPhoto } from '../api/uploads'
import AppLayout from '../components/AppLayout'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import SelectItems from '../components/selling/SelectItems'
import UploadLinks from '../components/selling/UploadLinks'
import UploadStart from '../components/selling/UploadStart'
import Spinner from '../components/Spinner'
import readServerErrors from '../lib/readServerErrors'
import { sampleUpload } from '../sample/upload'

const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const PHOTO_TYPES = ['image/jpeg', 'image/png']
// After this long without an answer, the seller is offered boxes drawn by hand.
const SLOW_DETECT_MS = 15000

// Step 1. The screen is always in one phase: choose, loading, uploading, detecting,
// selecting, nothing or failed. The address can force a phase for demos:
// /sell?state=uploading, detecting, nothing, failed or select.
export default function SellPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const resumeId = searchParams.get('upload')

  // location.state is data passed along with a navigation. It brings the upload, the ticks, the
  // drawn boxes, the crops and the typed details back when the seller returns from step 2.
  const comingBack = location.state
  const [phase, setPhase] = useState(comingBack?.upload ? 'selecting' : resumeId ? 'loading' : 'choose')
  // null means the sample photo is in use.
  const [upload, setUpload] = useState(comingBack?.upload ?? null)
  const [message, setMessage] = useState('')
  const [isSlow, setIsSlow] = useState(false)
  const [startDrawing, setStartDrawing] = useState(false)
  // Each upload or detect run gets a number. An answer from an older run is ignored,
  // for example a detect answer that arrives after the seller chose to draw by hand.
  const runNumber = useRef(0)

  const demoStep = searchParams.get('state')
  const step = demoStep === 'select' ? 'selecting' : (demoStep ?? phase)

  // Offer boxes by hand if detecting takes too long. The cleanup stops the timer when the
  // phase changes or the page closes.
  useEffect(() => {
    if (phase !== 'detecting') {
      return
    }
    const timer = setTimeout(() => setIsSlow(true), SLOW_DETECT_MS)
    return () => clearTimeout(timer)
  }, [phase])

  // Resume an unfinished upload: /sell?upload=9
  useEffect(() => {
    if (!resumeId) {
      return
    }
    let isCancelled = false
    getUpload(resumeId)
      .then((found) => {
        if (isCancelled) {
          return
        }
        if (found.status === 'uploaded') {
          runDetect(found)
        } else if (found.status === 'detected' && found.candidates.length > 0) {
          setUpload(found)
          setPhase('selecting')
        } else if (found.status === 'detected') {
          setUpload(found)
          setPhase('nothing')
        } else if (found.status === 'detection_failed') {
          setUpload(found)
          setPhase('failed')
        } else {
          setMessage('That photo was already published. Choose a new one.')
          setPhase('choose')
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setMessage('We could not open that photo. Choose it again.')
          setPhase('choose')
        }
      })
    return () => {
      isCancelled = true
    }
    // runDetect only uses state setters and a ref, so it is safe to leave out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeId])

  async function runDetect(found) {
    runNumber.current += 1
    const run = runNumber.current
    setUpload(found)
    setIsSlow(false)
    setPhase('detecting')

    try {
      const result = await detectItems(found.id)
      if (run !== runNumber.current) {
        return
      }
      setUpload(result)
      setPhase(result.candidates.length === 0 ? 'nothing' : 'selecting')
    } catch {
      if (run === runNumber.current) {
        setPhase('failed')
      }
    }
  }

  async function handleChoose(file) {
    if (!PHOTO_TYPES.includes(file.type)) {
      setMessage('Choose a JPEG or PNG photo.')
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setMessage('That photo is over 10 MB. Choose a smaller one.')
      return
    }

    setMessage('')
    runNumber.current += 1
    const run = runNumber.current
    setPhase('uploading')

    let uploaded
    try {
      uploaded = await uploadPhoto(file)
    } catch (error) {
      if (run === runNumber.current) {
        const { fieldErrors, formError } = readServerErrors(error)
        setMessage(fieldErrors.photo ?? formError)
        setPhase('choose')
      }
      return
    }
    if (run === runNumber.current) {
      runDetect(uploaded)
    }
  }

  // The seller gives up on detection and draws the boxes. The selector opens with drawing on.
  function handleDrawByHand() {
    runNumber.current += 1
    setUpload({ ...(upload ?? sampleUpload), candidates: [] })
    setStartDrawing(true)
    setPhase('selecting')
    setSearchParams({})
  }

  function handleChooseAnother() {
    runNumber.current += 1
    setUpload(null)
    setStartDrawing(false)
    setMessage('')
    setPhase('choose')
    setSearchParams({})
  }

  const shownUpload = upload ?? sampleUpload
  // What step 2 sent back only applies to the same photo.
  const restored = comingBack?.upload?.id === upload?.id ? comingBack : null
  const drawn = restored?.drawn ?? []
  const validIds = [...shownUpload.candidates, ...drawn].map((item) => item.id)
  // The last sample item starts unticked, so both outline styles are visible.
  const startingIds = upload
    ? upload.candidates.map((item) => item.id)
    : sampleUpload.candidates.slice(0, -1).map((item) => item.id)
  const selectedIds = (restored?.selectedIds ?? startingIds).filter((id) => validIds.includes(id))

  // drawnBoxes are the boxes the seller drew by hand, so step 2 and the Back button can find them.
  function goToDetails(ids, drawnBoxes) {
    navigate('/sell/details', {
      state: {
        upload,
        selectedIds: ids,
        drawn: drawnBoxes,
        drafts: restored?.drafts,
        boxes: restored?.boxes,
      },
    })
  }

  function renderStep() {
    if (step === 'selecting') {
      return (
        <SelectItems
          upload={shownUpload}
          initialSelectedIds={selectedIds}
          initialDrawn={drawn}
          startDrawing={startDrawing}
          onNext={goToDetails}
          onChooseAnother={handleChooseAnother}
        />
      )
    }

    if (step === 'loading') {
      return <Spinner label="Opening your photo" />
    }

    if (step === 'uploading' || step === 'detecting') {
      return (
        <div className="text-center">
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Sell an item</h1>
          <Spinner label={step === 'uploading' ? 'Uploading your photo' : 'Finding items in your photo'} />
          {step === 'detecting' && isSlow && (
            <p className="mb-2 text-muted">This is taking longer than usual. You can wait, or draw the boxes yourself.</p>
          )}
          <UploadLinks
            onDrawByHand={step === 'detecting' && isSlow ? handleDrawByHand : undefined}
            onChooseAnother={handleChooseAnother}
          />
        </div>
      )
    }

    if (step === 'nothing') {
      return (
        <EmptyState
          headingLevel="h1"
          title="No items found"
          message="Try a brighter photo with a little space between the items. Or draw the boxes yourself."
          action={<UploadLinks onDrawByHand={handleDrawByHand} onChooseAnother={handleChooseAnother} />}
        />
      )
    }

    if (step === 'failed') {
      return (
        <div className="text-center">
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Sell an item</h1>
          <ErrorMessage message="We could not look through your photo. Draw the boxes yourself, start again, or add the item yourself." />
          <UploadLinks onDrawByHand={handleDrawByHand} onChooseAnother={handleChooseAnother} />
        </div>
      )
    }

    return (
      <UploadStart
        onChoose={handleChoose}
        error={message}
        onUseSample={() => setSearchParams({ state: 'select' })}
      />
    )
  }

  return <AppLayout>{renderStep()}</AppLayout>
}

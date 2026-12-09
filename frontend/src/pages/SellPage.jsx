import { useLocation, useNavigate, useSearchParams } from 'react-router'
import AppLayout from '../components/AppLayout'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import SelectItems from '../components/selling/SelectItems'
import UploadLinks from '../components/selling/UploadLinks'
import UploadStart from '../components/selling/UploadStart'
import Spinner from '../components/Spinner'
import { sampleUpload } from '../sample/upload'

// Until the upload API exists, the address picks the step, so every state can be opened:
// /sell?state=uploading, detecting, nothing, failed or select.
export default function SellPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const step = searchParams.get('state')

  // location.state is data passed along with a navigation. It brings the ticks and the typed
  // details back when the seller returns from step 2.
  const drafts = location.state?.drafts
  // The last sample item starts unticked, so both outline styles are visible.
  const selectedIds =
    location.state?.selectedIds ?? sampleUpload.candidates.slice(0, -1).map((item) => item.id)

  function goToDetails(ids) {
    navigate('/sell/details', { state: { selectedIds: ids, drafts } })
  }

  function renderStep() {
    if (step === 'select') {
      return <SelectItems upload={sampleUpload} initialSelectedIds={selectedIds} onNext={goToDetails} />
    }

    if (step === 'uploading' || step === 'detecting') {
      return (
        <div className="text-center">
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Sell an item</h1>
          <Spinner label={step === 'uploading' ? 'Uploading your photo' : 'Finding items in your photo'} />
          <UploadLinks />
        </div>
      )
    }

    if (step === 'nothing') {
      return (
        <EmptyState
          headingLevel="h1"
          title="No items found"
          message="Try a brighter photo with a little space between the items."
          action={<UploadLinks />}
        />
      )
    }

    if (step === 'failed') {
      return (
        <div className="text-center">
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Sell an item</h1>
          <ErrorMessage message="We could not look through your photo. Start again, or add the item yourself." />
          <UploadLinks />
        </div>
      )
    }

    return <UploadStart onUseSample={() => setSearchParams({ state: 'select' })} />
  }

  return <AppLayout>{renderStep()}</AppLayout>
}

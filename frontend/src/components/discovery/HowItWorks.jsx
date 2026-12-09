import { Link } from 'react-router'
import { sampleUpload } from '../../sample/upload'
import { textLink } from '../linkStyles'

const steps = [
  { title: 'Upload a shelf', text: 'Take one clear photo of your shelf or desk.' },
  { title: 'Tap what to sell', text: 'Pick the items you want to list. Leave the rest.' },
  { title: 'Publish to the feed', text: 'Add a price and a short title, then go live.' },
]

function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="py-16 sm:py-24">
      <h2 id="how-it-works" className="font-serif text-4xl tracking-tight text-balance sm:text-6xl">
        One photo. Several listings.
      </h2>
      <div className="mt-10 grid items-center gap-10 md:grid-cols-[3fr_2fr]">
        <div className="relative">
          <img
            src={sampleUpload.image_url}
            alt="Drawing of a shelf holding a jacket, textbook, kettle and plant, each outlined"
            className="block w-full rounded-xl"
          />
          {/* Box numbers are fractions of the photo, so percentages keep them lined up at any size. */}
          {sampleUpload.candidates.map(({ id, box }) => (
            <span
              key={id}
              aria-hidden="true"
              className="absolute rounded-lg border-2 border-brand sm:border-3"
              style={{
                left: `${box.x * 100}%`,
                top: `${box.y * 100}%`,
                width: `${box.width * 100}%`,
                height: `${box.height * 100}%`,
              }}
            />
          ))}
        </div>
        <div>
          <ol className="divide-y divide-line">
            {steps.map((step, number) => (
              <li key={step.title} className="py-5 first:pt-0">
                <h3 className="font-serif text-2xl">{number + 1}. {step.title}</h3>
                <p className="mt-1 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
          <Link to="/sell" className={`${textLink} font-semibold text-brand`}>Try it</Link>
        </div>
      </div>
    </section>
  )
}

export default HowItWorks

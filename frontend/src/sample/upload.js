import shelfPhoto from './shelf.svg'

// Box numbers are fractions of the photo from 0 to 1.
// image_url is a drawing that stands in for a photo, because there is no server upload yet.
export const sampleUpload = {
  id: 5,
  status: 'detected',
  image_url: shelfPhoto,
  candidates: [
    { id: 20, label: 'jacket', source: 'qwen', box: { x: 0.05, y: 0.25, width: 0.312, height: 0.5 } },
    { id: 21, label: 'textbook', source: 'qwen', box: { x: 0.4, y: 0.45, width: 0.15, height: 0.3 } },
    { id: 22, label: 'kettle', source: 'qwen', box: { x: 0.581, y: 0.462, width: 0.2, height: 0.288 } },
    { id: 23, label: 'plant', source: 'qwen', box: { x: 0.819, y: 0.333, width: 0.148, height: 0.417 } },
  ],
}

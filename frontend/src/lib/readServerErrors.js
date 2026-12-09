export default function readServerErrors(error) {
  const response = error.response

  if (response?.status === 422) {
    const fieldErrors = {}
    for (const [field, messages] of Object.entries(response.data?.errors ?? {})) {
      fieldErrors[field] = messages[0]
    }
    return { fieldErrors, formError: '' }
  }

  if (response?.status === 429) {
    return {
      fieldErrors: {},
      formError: 'Too many attempts. Please wait a minute and try again.',
    }
  }

  return {
    fieldErrors: {},
    formError: 'Something went wrong. Please try again.',
  }
}

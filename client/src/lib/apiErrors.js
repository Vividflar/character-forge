// Turns an axios error into a short, friendly message (or a list of messages) for the user.
export function getErrorMessages(err, fallback = 'Something went wrong. Please try again.') {
  if (!err.response) {
    return ["We couldn't reach the server. Check that the API is running and try again."]
  }

  const { status, data } = err.response
  if (status === 429) return ['Too many attempts. Please wait a minute and try again.']
  if (status === 401) return ['Incorrect email or password.']

  // Nest's ValidationPipe returns an array of messages for 400 errors
  if (Array.isArray(data?.message)) return data.message
  if (typeof data?.message === 'string') return [data.message]
  return [fallback]
}

export const getErrorMessage = (err, fallback) => getErrorMessages(err, fallback).join(' ')

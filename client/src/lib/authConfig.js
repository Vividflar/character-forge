// axios config that sends the logged-in user's JWT with a request
export const authConfig = (token, extra = {}) => ({
  ...extra,
  headers: { Authorization: `Bearer ${token}` },
})

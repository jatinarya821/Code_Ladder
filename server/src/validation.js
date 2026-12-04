export function fail(status, message) {
  throw Object.assign(new Error(message), { publicStatus: status })
}

export function fields(body, allowed) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      !Object.keys(body).length || Object.keys(body).some(key => !allowed.includes(key))) {
    fail(400, 'Check the submitted fields.')
  }
  return body
}

export function textField(value, label, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    fail(400, 'Enter a valid ' + label + '.')
  }
  return value.trim()
}

export function pagination(query) {
  const { page = '1', limit = '20' } = query
  const positive = value => typeof value === 'string' && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value))
  if (!positive(page) || !positive(limit) || +limit > 100 || !Number.isSafeInteger((page - 1) * limit)) {
    fail(400, 'Use a positive page and a limit from 1 to 100.')
  }
  return { page: Number(page), limit: Number(limit), skip: (page - 1) * limit }
}

export const address = 'papergallery@163.com'

export function draftLink(subject: string, body: string) {
  const params = new URLSearchParams({ subject })
  if (body) params.set('body', body.replace(/\r?\n/g, '\r\n'))
  return 'mailto:' + address + '?' + params.toString().replaceAll('+', '%20')
}

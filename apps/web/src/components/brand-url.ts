// The CLI supplies the same API with module-relative asset URLs.
export function brandUrl(file: string, thumbnail = false) {
  if (thumbnail) return import.meta.env.BASE_URL + 'avatars/' + file
  return import.meta.env.BASE_URL + (file === 'tomo.svg' ? file : 'brand/' + file)
}

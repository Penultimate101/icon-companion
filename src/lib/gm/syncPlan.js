// What to do when the page and the sync folder meet: `version` is the file in the folder, `last` the
// version this browser last matched, `changed` whether this page has changed since, `blank` whether
// it was never used, and `keep` the GM's choice ('folder' or 'here') when both sides changed.
export function plan({ version, last, changed, blank, keep }) {
  if (!version) return 'save'
  if (version === last) return changed ? 'save' : 'nothing'
  if (!changed || blank || keep === 'folder') return 'load'
  return keep === 'here' ? 'replace' : 'ask'
}

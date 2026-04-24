import './style.css'
import countriesData from 'world-countries'
import type { Country } from 'world-countries'
import { Globe } from './globe.ts'
import type { GlobeRow } from './globe.ts'
import { capitalCoords } from './capital-coords.ts'

type SortKey = 'country' | 'capital' | 'region' | 'un'

interface Row {
  country: string
  capital: string
  region: string
  subregion: string
  unMember: boolean
  cca2: string
  flag: string
  regionClass: string
  lat: number     // country geographic center
  lng: number
  capLat: number  // capital city precise coordinates
  capLng: number
}

function regionClass(region: string): string {
  const map: Record<string, string> = {
    Africa:    'reg-africa',
    Americas:  'reg-americas',
    Asia:      'reg-asia',
    Europe:    'reg-europe',
    Oceania:   'reg-oceania',
    Antarctic: 'reg-antarctic',
  }
  return map[region] ?? 'reg-other'
}

function toRows(countries: Country[]): Row[] {
  return countries.map((c) => ({
    country:     c.name.common,
    capital:     c.capital.length ? c.capital.join(' · ') : '—',
    region:      c.region || '—',
    subregion:   c.subregion || '—',
    unMember:    c.unMember,
    cca2:        c.cca2,
    flag:        c.flag ?? '',
    regionClass: regionClass(c.region),
    lat:         c.latlng[0] ?? 0,
    lng:         c.latlng[1] ?? 0,
    capLat:      capitalCoords(c.cca2, c.latlng[0] ?? 0, c.latlng[1] ?? 0)[0],
    capLng:      capitalCoords(c.cca2, c.latlng[0] ?? 0, c.latlng[1] ?? 0)[1],
  }))
}

const ALL_ROWS = toRows(countriesData as Country[])

const GLOBE_ROWS: GlobeRow[] = ALL_ROWS.map((r) => ({
  cca2:    r.cca2,
  lat:     r.lat,
  lng:     r.lng,
  capLat:  r.capLat,
  capLng:  r.capLng,
  capital: r.capital,
  country: r.country,
  region:  r.region,
}))

function sortRows(rows: Row[], key: SortKey, dir: 1 | -1): Row[] {
  return [...rows].sort((a, b) => {
    if (key === 'un') {
      if (a.unMember !== b.unMember) return a.unMember ? -dir : dir
      return dir * a.country.localeCompare(b.country, undefined, { sensitivity: 'base' })
    }
    const av = key === 'country' ? a.country : key === 'capital' ? a.capital : a.region
    const bv = key === 'country' ? b.country : key === 'capital' ? b.capital : b.region
    return dir * av.localeCompare(bv, undefined, { sensitivity: 'base' })
  })
}

function filterRows(rows: Row[], query: string, region: string): Row[] {
  const q = query.trim().toLowerCase()
  return rows.filter((r) => {
    if (region && r.region !== region) return false
    if (!q) return true
    return (
      r.country.toLowerCase().includes(q)   ||
      r.capital.toLowerCase().includes(q)   ||
      r.region.toLowerCase().includes(q)    ||
      r.subregion.toLowerCase().includes(q) ||
      r.cca2.toLowerCase().includes(q)
    )
  })
}

const REGIONS = [...new Set(ALL_ROWS.map((r) => r.region).filter((x) => x && x !== '—'))].sort(
  (a, b) => a.localeCompare(b),
)

const SORT_DEFS: { key: SortKey; label: string }[] = [
  { key: 'country', label: 'Country' },
  { key: 'capital', label: 'Capital' },
  { key: 'region',  label: 'Region'  },
  { key: 'un',      label: 'UN first'},
]

let sortKey: SortKey = 'country'
let sortDir: 1 | -1  = 1

let searchEl:    HTMLInputElement
let regionEl:    HTMLSelectElement
let statShown:   HTMLSpanElement
let tbody:       HTMLTableSectionElement
let sortButtonsEl: HTMLDivElement
let globe: Globe | null = null
let pendingHighlight: Set<string> | null = null
let pendingFocus: { lat: number; lng: number } | null = null

function renderSortButtons(): void {
  sortButtonsEl.replaceChildren()
  for (const { key, label } of SORT_DEFS) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'sort-btn' + (sortKey === key ? ' is-active' : '')
    btn.dataset.sort = key
    btn.setAttribute('aria-pressed', sortKey === key ? 'true' : 'false')
    btn.textContent = label
    btn.addEventListener('click', () => {
      if (sortKey === key) sortDir = (-sortDir) as 1 | -1
      else {
        sortKey = key
        sortDir = key === 'un' ? -1 : 1
      }
      renderSortButtons()
      renderTable()
    })
    sortButtonsEl.appendChild(btn)
  }
}

function renderTable(): void {
  const filtered = filterRows(ALL_ROWS, searchEl.value, regionEl.value)
  const sorted   = sortRows(filtered, sortKey, sortDir)
  statShown.textContent = String(sorted.length)

  // update globe dots — buffer if globe not ready yet
  const isFiltered = sorted.length < ALL_ROWS.length
  const activeSet  = isFiltered
    ? new Set(sorted.map((r) => r.cca2))
    : new Set(ALL_ROWS.map((r) => r.cca2))

  if (globe) {
    globe.highlight(activeSet)
    // Focus on the capital city of the first result (not country geographic center)
    if (isFiltered && sorted.length > 0) {
      globe.focusOn(sorted[0].capLat, sorted[0].capLng)
    }
  } else {
    pendingHighlight = activeSet
    if (isFiltered && sorted.length > 0) {
      pendingFocus = { lat: sorted[0].capLat, lng: sorted[0].capLng }
    }
  }

  tbody.replaceChildren()
  for (const r of sorted) {
    const tr = document.createElement('tr')
    tr.className = r.regionClass + (r.unMember ? ' row-un' : '')

    // country
    const tdCountry = document.createElement('td')
    tdCountry.dataset.label = 'Country'
    const flagSpan = document.createElement('span')
    flagSpan.className = 'flag-emoji'
    flagSpan.textContent = r.flag
    const info = document.createElement('span')
    info.className = 'country-info'
    const nameSpan = document.createElement('span')
    nameSpan.className = r.unMember ? 'name-un' : 'name'
    nameSpan.textContent = r.country
    const meta = document.createElement('span')
    meta.className = 'meta'
    meta.textContent = r.cca2 + (r.subregion && r.subregion !== '—' ? ' · ' + r.subregion : '')
    info.append(nameSpan, meta)
    const inner = document.createElement('div')
    inner.className = 'cell-country'
    inner.append(flagSpan, info)
    tdCountry.appendChild(inner)

    // capital
    const tdCap = document.createElement('td')
    tdCap.dataset.label = 'Capital'
    const capSpan = document.createElement('span')
    capSpan.className = 'capital-text'
    capSpan.textContent = r.capital
    tdCap.appendChild(capSpan)

    // region
    const tdReg = document.createElement('td')
    tdReg.dataset.label = 'Region'
    const rdot = document.createElement('span')
    rdot.className = 'region-dot'
    rdot.textContent = r.region
    tdReg.appendChild(rdot)

    // UN
    const tdUn = document.createElement('td')
    tdUn.dataset.label = 'UN'
    const badge = document.createElement('span')
    badge.className = r.unMember ? 'badge badge-yes' : 'badge badge-no'
    badge.textContent = r.unMember ? 'Member' : '—'
    tdUn.appendChild(badge)

    tr.append(tdCountry, tdCap, tdReg, tdUn)
    tbody.appendChild(tr)
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function buildTicker(): HTMLElement {
  const step = Math.floor(ALL_ROWS.length / 40)
  const sample: Row[] = []
  for (let i = 0; i < ALL_ROWS.length; i += step) sample.push(ALL_ROWS[i])

  const tickerDiv = el('div', 'ticker')
  tickerDiv.setAttribute('aria-hidden', 'true')
  const inner = el('div', 'ticker-inner')

  function makeItems(): DocumentFragment {
    const frag = document.createDocumentFragment()
    for (const r of sample) {
      const item    = el('span', 'ticker-item')
      const flagS   = el('span', 'flag');   flagS.textContent   = r.flag
      const countryS= el('span', 'country');countryS.textContent= r.country
      const sepS    = el('span', 'sep');    sepS.textContent    = '→'
      const capS    = el('span', 'capital');capS.textContent    = r.capital
      const dot     = el('span', 'dot')
      item.append(flagS, countryS, sepS, capS, dot)
      frag.appendChild(item)
    }
    return frag
  }

  inner.append(makeItems(), makeItems())
  tickerDiv.appendChild(inner)
  return tickerDiv
}

function buildShell(): void {
  const root = document.querySelector('#app')!
  root.replaceChildren()

  root.appendChild(buildTicker())

  const page = el('div', 'page')

  // ── hero ──
  const hero = el('header', 'hero')

  const eyebrow = el('p', 'eyebrow', 'World reference · ' + ALL_ROWS.length + ' territories')
  hero.appendChild(eyebrow)

  const heroGrid = el('div', 'hero-grid')

  // left column
  const heroLeft = el('div', 'hero-left')

  const h1 = el('h1', 'hero-title')
  h1.append(document.createTextNode('World'))
  const line2 = el('span', 'line2', 'Capitals')
  h1.appendChild(line2)
  heroLeft.appendChild(h1)

  const lead = el('p', 'hero-lead',
    "Every nation's seat of power, searchable in one place. Filter by region, sort by country or city — and watch the globe light up as you search.")
  heroLeft.appendChild(lead)

  const statsBox = el('div', 'hero-stats')
  const statTotal = el('div', 'stat')
  statTotal.append(el('span', 'stat-value', String(ALL_ROWS.length)), el('span', 'stat-label', 'territories'))
  const statUn = el('div', 'stat')
  statUn.append(el('span', 'stat-value', String(ALL_ROWS.filter((r) => r.unMember).length)), el('span', 'stat-label', 'UN members'))
  const statShowing = el('div', 'stat')
  statShown = el('span', 'stat-value', String(ALL_ROWS.length))
  statShowing.append(statShown, el('span', 'stat-label', 'showing'))
  statsBox.append(statTotal, statUn, statShowing)
  heroLeft.appendChild(statsBox)

  // right column — globe
  const heroRight = el('div', 'hero-right')
  const globeContainer = el('div', 'globe-container')
  heroRight.appendChild(globeContainer)

  heroGrid.append(heroLeft, heroRight)
  hero.appendChild(heroGrid)

  // ── controls ──
  const controls = el('section', 'controls')
  controls.setAttribute('aria-label', 'Filters')

  const controlRow = el('div', 'control-row')
  const searchLabel = el('label', 'sr-only', 'Search')
  searchLabel.htmlFor = 'search'
  searchEl = document.createElement('input')
  searchEl.id = 'search'
  searchEl.className = 'input search-input'
  searchEl.type = 'search'
  searchEl.placeholder = 'Search country, capital, region, ISO code…'
  searchEl.autocomplete = 'off'
  searchEl.addEventListener('input', () => renderTable())

  const regionLabel = el('label', 'sr-only', 'Region')
  regionLabel.htmlFor = 'region'
  regionEl = document.createElement('select')
  regionEl.id = 'region'
  regionEl.className = 'input'
  regionEl.setAttribute('aria-label', 'Filter by region')
  const optAll = document.createElement('option')
  optAll.value = ''
  optAll.textContent = 'All regions'
  regionEl.appendChild(optAll)
  for (const r of REGIONS) {
    const o = document.createElement('option')
    o.value = r
    o.textContent = r
    regionEl.appendChild(o)
  }
  regionEl.addEventListener('change', () => renderTable())

  controlRow.append(searchLabel, searchEl, regionLabel, regionEl)
  const divider = el('div', 'divider')
  const sortRow = el('div', 'sort-row')
  sortRow.setAttribute('role', 'toolbar')
  sortRow.setAttribute('aria-label', 'Sort')
  sortRow.appendChild(el('span', 'sort-label', 'Sort by'))
  sortButtonsEl = el('div', 'sort-buttons')
  sortButtonsEl.id = 'sort-buttons'
  sortRow.appendChild(sortButtonsEl)
  controls.append(controlRow, divider, sortRow)

  // ── table ──
  const tableShell = el('div', 'table-shell')
  const table = document.createElement('table')
  table.className = 'data-table'
  const thead = document.createElement('thead')
  const thr   = document.createElement('tr')
  for (const label of ['Country / territory', 'Capital', 'Region', 'UN']) {
    const th = document.createElement('th')
    th.scope = 'col'
    th.textContent = label
    thr.appendChild(th)
  }
  thead.appendChild(thr)
  tbody = document.createElement('tbody')
  table.append(thead, tbody)
  tableShell.appendChild(table)

  // ── footer ──
  const footer = el('footer', 'footer')
  const fp = el('p')
  const dot = el('span', 'footer-dot')
  const a1 = document.createElement('a')
  a1.href = 'https://github.com/mledoze/countries'
  a1.rel = 'noreferrer'; a1.target = '_blank'
  a1.textContent = 'mledoze/countries'
  const a2 = document.createElement('a')
  a2.href = 'https://en.wikipedia.org/wiki/List_of_national_capitals'
  a2.rel = 'noreferrer'; a2.target = '_blank'
  a2.textContent = 'Wikipedia'
  fp.append(
    document.createTextNode('Data: '), a1,
    document.createTextNode(' (ODbL) '), dot,
    document.createTextNode(' Source: '), a2,
  )
  footer.appendChild(fp)

  page.append(hero, controls, tableShell, footer)
  root.appendChild(page)

  // ── init globe (deferred so container has layout dimensions) ──
  requestAnimationFrame(() => {
    globe = new Globe(globeContainer, GLOBE_ROWS)
    if (pendingHighlight) {
      globe.highlight(pendingHighlight)
      pendingHighlight = null
    }
    if (pendingFocus) {
      globe.focusOn(pendingFocus.lat, pendingFocus.lng)
      pendingFocus = null
    }
  })
}

buildShell()
renderSortButtons()
renderTable()

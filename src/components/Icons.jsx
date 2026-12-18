// Small grey line icons (24 grid, 1.7 strokes, round ends) that mark the key sections so a reader can scan.
// Same style as the Grid Operations & Battery Dispatch dashboard. Decorative: each sits beside a text
// label, so it is hidden from screen readers.
const P = {
  problem: <><path d="M12 3.5 2.6 19.8h18.8z" /><path d="M12 9.5v4.8" /><path d="M12 17.2h.01" /></>,
  target: <><circle cx="12" cy="12" r="8.6" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /></>,
  answer: <><path d="M9.3 18h5.4M10.2 21h3.6" /><path d="M12 3a6 6 0 0 0-3.7 10.7c.7.6 1 1.3 1 2.1v.2h5.4v-.2c0-.8.3-1.5 1-2.1A6 6 0 0 0 12 3z" /></>,
  memo: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 16.8h4" /></>,
  options: <><path d="M9 6.5h11M9 12h11M9 17.5h11" /><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" /></>,
  recommend: <><circle cx="12" cy="12" r="9" /><path d="m8 12.4 2.7 2.7L16.2 9.6" /></>,
  risk: <><path d="M2.2 12S5.7 5.5 12 5.5 21.8 12 21.8 12 18.3 18.5 12 18.5 2.2 12 2.2 12z" /><circle cx="12" cy="12" r="3" /></>,
  owners: <><circle cx="9" cy="8" r="3.4" /><path d="M2.8 20.5c0-3.4 2.8-6.1 6.2-6.1s6.2 2.7 6.2 6.1" /><path d="M16 4.7a3.4 3.4 0 0 1 0 6.6M21.2 20.5c0-2.8-1.8-5.1-4.4-5.9" /></>,
  summary: <><rect x="3.5" y="3.5" width="17" height="17" rx="2.5" /><path d="M8 16.5v-4M12 16.5v-8.5M16 16.5v-6" /></>,
  chart: <><path d="M3.5 3.5v17h17" /><path d="M7.5 15.5 11 11l3 2.5 5.5-6.5" /><circle cx="19.5" cy="7" r="1.3" fill="currentColor" /></>,
  flow: <><rect x="3" y="3.5" width="7.5" height="5.5" rx="1.3" /><rect x="13.5" y="15" width="7.5" height="5.5" rx="1.3" /><path d="M6.75 9v4.2a4.5 4.5 0 0 0 4.5 4.5h2.2" /><path d="m11.4 15.6 2.1 2.1-2.1 2.1" /></>,
  // Key results
  pue: <><path d="M3.5 17a8.5 8.5 0 1 1 17 0" /><path d="M12 17l4.3-5.4" /><circle cx="12" cy="17" r="1.4" fill="currentColor" /><path d="M6.3 11.2l.9.7M12 8.5v1M17.7 11.2l-.9.7" /></>,
  wue: <><path d="M12 3.2s-6.3 6.9-6.3 11.1a6.3 6.3 0 0 0 12.6 0C18.3 10.1 12 3.2 12 3.2z" /><path d="M8.3 15h7.4" /></>,
  energy: <><path d="M13.2 2.8 5.6 13.4h5.7l-1 7.8 8.1-10.7h-5.7z" /></>,
  water: <><path d="M3 7.5c2.2 0 2.2-1.6 4.5-1.6S9.8 7.5 12 7.5s2.2-1.6 4.5-1.6S18.8 7.5 21 7.5" /><path d="M3 12.5c2.2 0 2.2-1.6 4.5-1.6s2.3 1.6 4.5 1.6 2.2-1.6 4.5-1.6 2.3 1.6 4.5 1.6" /><path d="M3 17.5c2.2 0 2.2-1.6 4.5-1.6s2.3 1.6 4.5 1.6 2.2-1.6 4.5-1.6 2.3 1.6 4.5 1.6" /></>,
  carbon: <><path d="M7 18.5h10.3a4 4 0 0 0 .4-8A5.8 5.8 0 0 0 6.6 9.7 4.4 4.4 0 0 0 7 18.5z" /></>,
  heat: <><path d="M12 21c-3.5 0-6-2.4-6-5.7 0-3.7 3-5.6 3.8-9.3 1.9 1.5 2.8 3.4 2.8 5.1.9-.6 1.6-1.7 1.7-2.9 2 1.7 3.7 4.5 3.7 7.1 0 3.3-2.5 5.7-6 5.7z" /><path d="M12 21c-1.4 0-2.4-1-2.4-2.4 0-1.6 1.4-2.5 2.4-3.8 1 1.3 2.4 2.2 2.4 3.8 0 1.4-1 2.4-2.4 2.4z" /></>,
}

export default function Icon({ name, badge, className = '' }) {
  const svg = (
    <svg className={'ico ' + className} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {P[name]}
    </svg>
  )
  return badge ? <span className="ico-badge" aria-hidden="true">{svg}</span> : svg
}

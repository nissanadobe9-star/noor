// Islamic occasions by (calculated) Hijri date. These are CALCULATED/ESTIMATED dates only;
// actual observance depends on local moon sighting and local authority announcements.
// `note` marks occasions whose observance is a matter of scholarly difference.
export const OCCASIONS = [
  { id: 'new-year', month: 1, day: 1, key: 'occ_new_year' },
  { id: 'ashura', month: 1, day: 10, key: 'occ_ashura' },
  { id: 'mawlid', month: 3, day: 12, key: 'occ_mawlid', contested: true },
  { id: 'isra-miraj', month: 7, day: 27, key: 'occ_isra', contested: true },
  { id: 'shaban-15', month: 8, day: 15, key: 'occ_shaban15', contested: true },
  { id: 'ramadan-start', month: 9, day: 1, key: 'occ_ramadan' },
  { id: 'laylat-qadr', month: 9, day: 27, key: 'occ_qadr', note: 'last_ten_odd' },
  { id: 'eid-fitr', month: 10, day: 1, key: 'occ_eid_fitr' },
  { id: 'arafah', month: 12, day: 9, key: 'occ_arafah' },
  { id: 'eid-adha', month: 12, day: 10, key: 'occ_eid_adha' },
];

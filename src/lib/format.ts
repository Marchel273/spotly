export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace('Rp', 'Rp ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatDistance(meters?: number): string {
  if (meters == null || Number.isNaN(meters)) return 'Sekitar kamu';
  if (meters < 1000) {
    const rounded = Math.max(50, Math.round(meters / 10) * 10);
    return `${rounded} m`;
  }
  const km = meters / 1000;
  return `${km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)} km`;
}

export function formatDateRangeID(startDate: string, endDate: string): string {
  try {
    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return `${startDate} – ${endDate}`;
    }
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
    if (sameMonth) {
      return `${start.getDate()} – ${end.getDate()} ${months[end.getMonth()]} ${end.getFullYear()}`;
    }
    return `${start.getDate()} ${months[start.getMonth()]} – ${end.getDate()} ${months[end.getMonth()]} ${end.getFullYear()}`;
  } catch {
    return `${startDate} – ${endDate}`;
  }
}

export function generateDaysBetween(startDate: string, endDate: string, tripId: string) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const diffDays = Math.max(1, Math.min(10, Math.round((end.getTime() - start.getTime()) / 86400000) + 1));
  const defaultTitles = [
    'Eksplorasi Ikonik & Kopi Pagi',
    'Kuliner Lokal & Santai Sore',
    'Hidden Gem & Oleh-Oleh',
    'Alam Sejuk & Sunset Spot',
    'WFC Santai & City Walk',
  ];

  return Array.from({ length: diffDays }, (_, idx) => {
    const d = new Date(start.getTime() + idx * 86400000);
    const iso = d.toISOString().slice(0, 10);
    return {
      id: `${tripId}-day-${idx + 1}`,
      trip_id: tripId,
      day_number: idx + 1,
      day_date: iso,
      title: `Day ${idx + 1} • ${defaultTitles[idx % defaultTitles.length]}`,
    };
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);
}

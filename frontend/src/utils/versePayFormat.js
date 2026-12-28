export function formatIDR(amount = 0) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function normalizeTarget(raw = '') {
  return String(raw).replace(/\s+/g, '').trim();
}

export function validateTarget(kind, rawValue) {
  const value = normalizeTarget(rawValue);
  if (!value) {
    return { ok: false, error: 'Tujuan wajib diisi sebelum lanjut.' };
  }

  if (kind === 'phone' || kind === 'ewallet') {
    const digitsOnly = value.replace(/[^0-9]/g, '');
    if (digitsOnly.length < 9 || digitsOnly.length > 15) {
      return { ok: false, error: 'Masukkan nomor HP aktif (9–15 digit).' };
    }
    return { ok: true, normalized: digitsOnly };
  }

  if (kind === 'pln') {
    const digitsOnly = value.replace(/[^0-9]/g, '');
    if (digitsOnly.length < 10) {
      return { ok: false, error: 'ID Pelanggan / Nomor Meter PLN minimal 10 digit.' };
    }
    return { ok: true, normalized: digitsOnly };
  }

  if (value.length < 4) {
    return { ok: false, error: 'User ID / ID Pelanggan terlalu pendek.' };
  }
  return { ok: true, normalized: value.toUpperCase() };
}

export function buildDestinationPreview(kind, normalized, label) {
  const tail = normalized.slice(-4).padStart(4, '0');
  const names = ['Raka Pratama', 'Nadia Kusuma', 'Dimas Saputra', 'Salsa Wijaya'];
  const idx = tail.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % names.length;

  if (kind === 'ewallet') {
    return {
      accountName: `${names[idx]} (${label})`,
      status: 'Akun Terverifikasi',
    };
  }
  if (kind === 'pln') {
    return {
      accountName: `R1M / 1300VA • ${names[idx]}`,
      status: 'Meter Aktif',
    };
  }
  if (kind === 'game') {
    return {
      accountName: `Player_${tail}`,
      status: 'UID Ditemukan',
    };
  }
  return {
    accountName: `${names[idx]} • Prabayar`,
    status: 'Nomor Aktif',
  };
}

export function calculateAdminFee(category, baseAmount) {
  const amt = Number(baseAmount || 0);
  if (amt <= 0) return 0;
  if (category === 'transfer') return 0;
  if (category === 'ewallet') return 1500;
  if (category === 'game') return 1000;
  return 1500;
}

export const MAX_WALLET_BALANCE = 2_000_000;

export function getRemainingBalanceQuota(currentBalance = 0) {
  const safeBalance = Math.max(0, Number(currentBalance) || 0);
  return Math.max(0, MAX_WALLET_BALANCE - safeBalance);
}

export function validateTopUpAmount(currentBalance = 0, amount = 0) {
  const safeBalance = Math.max(0, Number(currentBalance) || 0);
  const safeAmount = Number(amount) || 0;
  const remaining = getRemainingBalanceQuota(safeBalance);

  if (safeAmount <= 0) {
    return {
      ok: false,
      remaining,
      message: 'Masukkan nominal top-up yang valid.',
    };
  }

  if (safeBalance + safeAmount > MAX_WALLET_BALANCE) {
    return {
      ok: false,
      remaining,
      message: `Melebihi batas saldo maksimal Rp 2.000.000. Sisa kuota: Rp ${remaining.toLocaleString('id-ID')}.`,
    };
  }

  return {
    ok: true,
    remaining: remaining - safeAmount,
    message: '',
  };
}

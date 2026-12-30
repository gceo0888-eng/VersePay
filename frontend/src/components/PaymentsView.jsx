import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatIDR } from '../utils/versePayFormat';

const CONTACTS = [
  { id: 'c-1', name: 'Maria Christopher', handle: '@mariach', phone: '+6281299001122', initials: 'MC' },
  { id: 'c-2', name: 'Raka Pratama', handle: '@rakap', phone: '+6281377889900', initials: 'RP' },
  { id: 'c-3', name: 'Nadia Putri', handle: '@nadiap', phone: '+6285611223344', initials: 'NP' },
  { id: 'c-4', name: 'Dimas Arya', handle: '@dimas_a', phone: '+6282155667788', initials: 'DA' },
  { id: 'c-5', name: 'Salsa Maharani', handle: '@salsam', phone: '+6287833445566', initials: 'SM' },
];

const BILL_MONEY_PARTICLES = [
  { id: 1, left: '12%', delay: '0ms', rotate: '-16deg', top: '20%' },
  { id: 2, left: '22%', delay: '140ms', rotate: '12deg', top: '56%' },
  { id: 3, left: '34%', delay: '260ms', rotate: '-9deg', top: '28%' },
  { id: 4, left: '44%', delay: '90ms', rotate: '18deg', top: '62%' },
  { id: 5, left: '54%', delay: '320ms', rotate: '-14deg', top: '22%' },
  { id: 6, left: '63%', delay: '190ms', rotate: '10deg', top: '54%' },
  { id: 7, left: '72%', delay: '390ms', rotate: '-20deg', top: '32%' },
  { id: 8, left: '80%', delay: '220ms', rotate: '14deg', top: '58%' },
];

function formatNoSpaceIDR(value) {
  const digits = String(Math.max(0, Math.floor(Number(value) || 0)));
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp${grouped}`;
}

function MoneyBillIcon() {
  return (
    <svg viewBox="0 0 28 16" fill="none" aria-hidden="true">
      <rect
        x="1"
        y="1"
        width="26"
        height="14"
        rx="3"
        fill="rgba(255,255,255,0.28)"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="1.4"
      />
      <circle cx="14" cy="8" r="3" stroke="#ffffff" strokeWidth="1.4" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path d="M4.5 10h11M11 5.5 15.5 10 11 14.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path d="M4.5 10.5 8.2 14.2 15.8 6.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FloatingSuccessToast({ toast, onOpenReceipt, onDismiss }) {
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef(null);

  useEffect(() => {
    if (!toast) return undefined;
    setDragY(0);
    const timer = window.setTimeout(() => {
      onDismiss?.();
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast || typeof document === 'undefined') return null;

  function handlePointerDown(e) {
    startYRef.current = e.clientY;
  }

  function handlePointerMove(e) {
    if (startYRef.current === null) return;
    const delta = e.clientY - startYRef.current;
    if (delta < 0) setDragY(delta);
  }

  function handlePointerUp() {
    if (startYRef.current === null) return;
    if (dragY < -36) {
      onDismiss?.();
    } else {
      setDragY(0);
    }
    startYRef.current = null;
  }

  return createPortal(
    <div className="vp-floating-toast-wrap">
      <div
        className="vp-floating-toast"
        style={{ transform: `translateY(${dragY}px)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={onDismiss}
        role="status"
      >
        <div className="vp-toast-avatar-wrap">
          <div className="vp-toast-avatar">{toast.initials}</div>
          <span className="vp-toast-badge">
            <CheckIcon />
          </span>
        </div>
        <div className="vp-toast-body">
          <div className="vp-toast-title">Uang terkirim</div>
          <div className="vp-toast-sub">
            {toast.firstName} menerima {formatNoSpaceIDR(toast.amount)}.{' '}
            <button
              type="button"
              className="vp-toast-link"
              onClick={(e) => {
                e.stopPropagation();
                onOpenReceipt?.(toast.receipt);
                onDismiss?.();
              }}
            >
              Lihat bukti.
            </button>
          </div>
        </div>
        <div className="vp-toast-time">baru saja</div>
      </div>
    </div>,
    document.body
  );
}

export default function PaymentsView({
  wallet,
  onSendMoney,
  onOpenReceipt,
  onNotice,
}) {
  const balance = Math.max(0, Math.floor(Number(wallet?.balance || 0)));

  const [amountRaw, setAmountRaw] = useState('248000');
  const [recipientState, setRecipientState] = useState('initial'); // 'initial' | 'expanded' | 'selected'
  const [selectedContact, setSelectedContact] = useState(null);
  const [checkingContactId, setCheckingContactId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllContacts, setShowAllContacts] = useState(false);

  const [sendPhase, setSendPhase] = useState('idle'); // 'idle' | 'sending' | 'sent'
  const [swipeRatio, setSwipeRatio] = useState(0);
  const [isDraggingSwipe, setIsDraggingSwipe] = useState(false);
  const [isReturningSwipe, setIsReturningSwipe] = useState(false);
  const [floatingToast, setFloatingToast] = useState(null);

  const trackRef = useRef(null);
  const dragPointerIdRef = useRef(null);
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const numericAmount = useMemo(() => {
    const parsed = Number(amountRaw || '0');
    return Number.isFinite(parsed) ? Math.floor(parsed) : 0;
  }, [amountRaw]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = !q
      ? CONTACTS
      : CONTACTS.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.handle.toLowerCase().includes(q) ||
            c.phone.includes(q)
        );
    return showAllContacts ? base : base.slice(0, 5);
  }, [searchQuery, showAllContacts]);

  const amountDigitsGrouped = useMemo(() => {
    const clean = String(numericAmount);
    return clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }, [numericAmount]);

  function schedule(fn, delay) {
    const id = window.setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  }

  function appendKeypadToken(token) {
    if (sendPhase !== 'idle') return;
    if (recipientState === 'expanded') setRecipientState('initial');

    if (token === 'backspace') {
      setAmountRaw((prev) => {
        if (prev.length <= 1) return '0';
        return prev.slice(0, -1);
      });
      return;
    }

    const nextStr =
      amountRaw === '0'
        ? token === '000'
          ? '0'
          : token
        : `${amountRaw}${token}`;

    const nextNum = Number(nextStr);
    if (!Number.isFinite(nextNum)) return;

    if (nextNum > balance) {
      onNotice?.(`Nominal melebihi saldo (${formatIDR(balance)})`);
      return;
    }

    setAmountRaw(String(nextNum));
  }

  function handleExpandRecipient() {
    if (sendPhase !== 'idle') return;
    setRecipientState('expanded');
  }

  function handleSelectContact(contact) {
    if (checkingContactId || sendPhase !== 'idle') return;
    setCheckingContactId(contact.id);
    schedule(() => {
      setSelectedContact(contact);
      setCheckingContactId(null);
      setRecipientState('selected');
      setSwipeRatio(0);
      setIsReturningSwipe(false);
    }, 250);
  }

  function handleClearRecipient(e) {
    e?.stopPropagation?.();
    if (sendPhase !== 'idle') return;
    setSelectedContact(null);
    setRecipientState('initial');
    setSwipeRatio(0);
    setIsReturningSwipe(false);
  }

  function computeRatioFromClientX(clientX) {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const thumbSize = 46;
    const usable = Math.max(1, rect.width - thumbSize - 8);
    const raw = (clientX - rect.left - 4 - thumbSize / 2) / usable;
    return Math.max(0, Math.min(1, raw));
  }

  async function runAsyncTransfer(contact, amountToSend) {
    const payload = {
      recipient: contact.phone,
      recipientName: contact.name,
      amount: amountToSend,
      note: `Transfer ke ${contact.name}`,
      authMethod: 'swipe-glass-async',
    };

    const result = onSendMoney?.(payload);
    if (result && typeof result.then === 'function') {
      const serverData = await result;
      return { ...payload, ...(serverData && typeof serverData === 'object' ? serverData : {}) };
    }

    await new Promise((resolve) => window.setTimeout(resolve, 1500));
    return payload;
  }

  function triggerSendFlow(contact, amountToSend) {
    setSendPhase('sending');
    setSwipeRatio(1);
    setIsDraggingSwipe(false);

    const firstName = (contact.name || 'Penerima').split(' ')[0];

    runAsyncTransfer(contact, amountToSend)
      .then((receiptPayload) => {
        setSendPhase('sent');
        setFloatingToast({
          id: Date.now(),
          initials: contact.initials,
          firstName,
          amount: amountToSend,
          receipt: receiptPayload,
        });

        schedule(() => {
          setSendPhase('idle');
          setSwipeRatio(0);
          setSelectedContact(null);
          setRecipientState('initial');
          setAmountRaw('0');
        }, 1000);
      })
      .catch(() => {
        setSendPhase('idle');
        setIsReturningSwipe(true);
        setSwipeRatio(0);
        schedule(() => setIsReturningSwipe(false), 320);
        onNotice?.('Transfer gagal diproses, saldo tidak berubah');
      });
  }

  function handleSwipePointerDown(e) {
    if (recipientState !== 'selected' || !selectedContact || sendPhase !== 'idle') return;
    if (numericAmount <= 0) {
      onNotice?.('Masukkan nominal terlebih dahulu');
      return;
    }
    if (numericAmount > balance) {
      onNotice?.('Saldo tidak mencukupi');
      return;
    }

    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragPointerIdRef.current = e.pointerId;
    setIsReturningSwipe(false);
    setIsDraggingSwipe(true);
    setSwipeRatio(computeRatioFromClientX(e.clientX));
  }

  function handleSwipePointerMove(e) {
    if (!isDraggingSwipe || dragPointerIdRef.current !== e.pointerId) return;
    setSwipeRatio(computeRatioFromClientX(e.clientX));
  }

  function handleSwipePointerUp(e) {
    if (!isDraggingSwipe || dragPointerIdRef.current !== e.pointerId) return;
    dragPointerIdRef.current = null;
    setIsDraggingSwipe(false);

    if (swipeRatio >= 0.8 && selectedContact) {
      triggerSendFlow(selectedContact, numericAmount);
    } else {
      setIsReturningSwipe(true);
      setSwipeRatio(0);
      schedule(() => setIsReturningSwipe(false), 320);
    }
  }

  const showCursor = recipientState !== 'expanded' && sendPhase === 'idle';
  const fadeTextOpacity = Math.max(0, 1 - Math.max(0, (swipeRatio - 0.4) / 0.45));
  const firstNameSelected = selectedContact ? selectedContact.name.split(' ')[0] : '';

  const trackWidthPx = trackRef.current?.clientWidth || 320;
  const thumbTravelPx = Math.max(0, trackWidthPx - 54);
  const thumbTranslateX =
    sendPhase === 'sending' || sendPhase === 'sent'
      ? thumbTravelPx
      : swipeRatio * thumbTravelPx;

  return (
    <div className="lg-view-enter vp-pay-flow-page">
      <FloatingSuccessToast
        toast={floatingToast}
        onOpenReceipt={onOpenReceipt}
        onDismiss={() => setFloatingToast(null)}
      />

      <section className="vp-amount-hero">
        <div className="vp-amount-display-row">
          <span className="vp-amount-rp">Rp</span>
          <span className="vp-amount-number">{amountDigitsGrouped}</span>
          {showCursor && <span className="vp-amount-caret" aria-hidden="true" />}
        </div>
        <div className="vp-amount-balance-meta">
          Saldo {formatNoSpaceIDR(balance)} · Bebas biaya
        </div>
      </section>

      <section
        className={`vp-morph-card vp-morph-card--${recipientState} ${
          sendPhase !== 'idle' ? 'is-sending' : ''
        }`}
      >
        {recipientState === 'initial' && (
          <>
            <div className="vp-morph-header">
              <span className="vp-morph-label">Kirim ke</span>
            </div>
            <div className="vp-morph-avatar-row">
              <button
                type="button"
                className="vp-avatar-stack-pill"
                onClick={handleExpandRecipient}
                aria-label="Pilih penerima"
              >
                <span className="vp-avatar-stack">
                  {CONTACTS.slice(0, 4).map((c) => (
                    <span key={c.id} className="vp-avatar-mini">
                      {c.initials}
                    </span>
                  ))}
                </span>
              </button>
              <button
                type="button"
                className="vp-add-recipient-btn"
                onClick={handleExpandRecipient}
                aria-label="Tambah penerima"
              >
                +
              </button>
            </div>
            <button
              type="button"
              className="vp-swipe-track vp-swipe-track--disabled"
              onClick={handleExpandRecipient}
            >
              <span className="vp-swipe-thumb vp-swipe-thumb--muted">
                <ArrowRightIcon />
              </span>
              <span className="vp-swipe-label">Pilih penerima dulu</span>
              <span className="vp-swipe-chevrons" aria-hidden="true" />
            </button>
          </>
        )}

        {recipientState === 'expanded' && (
          <div className="vp-recipient-picker">
            <div className="vp-picker-head">
              <div>
                <div className="vp-picker-title">Pilih penerima</div>
                <div className="vp-picker-sub">
                  Tap foto untuk kirim {formatNoSpaceIDR(numericAmount)}
                </div>
              </div>
              <button
                type="button"
                className="lg-back-pill"
                onClick={() => setRecipientState('initial')}
              >
                Tutup
              </button>
            </div>

            <input
              type="text"
              className="vp-glass-search"
              placeholder="Cari nama, @tag atau no. HP"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <div className="vp-picker-section-row">
              <span>Terbaru</span>
              <button
                type="button"
                className="vp-picker-all-btn"
                onClick={() => setShowAllContacts((prev) => !prev)}
              >
                {showAllContacts ? 'Ringkas' : 'Lihat semua'}
              </button>
            </div>

            <div className="vp-contact-strip">
              {filteredContacts.map((contact) => {
                const isChecking = checkingContactId === contact.id;
                return (
                  <button
                    key={contact.id}
                    type="button"
                    className="vp-contact-item"
                    onClick={() => handleSelectContact(contact)}
                  >
                    <div className="vp-contact-avatar-wrap">
                      <div className="vp-contact-avatar">{contact.initials}</div>
                      {isChecking && (
                        <span className="vp-contact-check-badge">
                          <CheckIcon />
                        </span>
                      )}
                    </div>
                    <span className="vp-contact-name truncate">
                      {contact.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {recipientState === 'selected' && selectedContact && (
          <>
            <div className="vp-morph-header">
              <span className="vp-morph-label">Kirim ke</span>
              <span className="vp-morph-selected-name">{selectedContact.name}</span>
            </div>

            <div className="vp-morph-avatar-row vp-morph-avatar-row--end">
              <div className="vp-selected-avatar-wrap">
                <div className="vp-selected-avatar">{selectedContact.initials}</div>
                {sendPhase === 'idle' && (
                  <button
                    type="button"
                    className="vp-clear-recipient-btn"
                    aria-label="Batalkan penerima"
                    onClick={handleClearRecipient}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            <div
              ref={trackRef}
              className={`vp-swipe-track vp-swipe-track--active ${
                sendPhase === 'sending' ? 'is-sending' : ''
              } ${sendPhase === 'sent' ? 'is-sent' : ''}`}
            >
              {sendPhase === 'sending' && (
                <div className="vp-money-particles" aria-hidden="true">
                  {BILL_MONEY_PARTICLES.map((p) => (
                    <span
                      key={p.id}
                      className="vp-money-particle"
                      style={{
                        left: p.left,
                        top: p.top,
                        animationDelay: p.delay,
                        '--bill-rot': p.rotate,
                      }}
                    >
                      <MoneyBillIcon />
                    </span>
                  ))}
                </div>
              )}

              <div
                className={`vp-swipe-thumb vp-swipe-thumb--primary ${
                  isReturningSwipe ? 'is-spring-back' : ''
                }`}
                style={{ transform: `translateX(${thumbTranslateX}px)` }}
                onPointerDown={handleSwipePointerDown}
                onPointerMove={handleSwipePointerMove}
                onPointerUp={handleSwipePointerUp}
                onPointerCancel={handleSwipePointerUp}
              >
                {sendPhase === 'sent' ? <CheckIcon /> : <ArrowRightIcon />}
              </div>

              <span
                className="vp-swipe-label vp-swipe-label--light"
                style={{ opacity: sendPhase === 'idle' ? fadeTextOpacity : 1 }}
              >
                {sendPhase === 'sending' && `Mengirim ke ${firstNameSelected}...`}
                {sendPhase === 'sent' && `Terkirim ke ${firstNameSelected}`}
                {sendPhase === 'idle' && `Geser untuk kirim ${formatNoSpaceIDR(numericAmount)}`}
              </span>

              {sendPhase === 'idle' && (
                <span className="vp-swipe-chevrons vp-shimmer" aria-hidden="true">
                  &gt;&gt;&gt;
                </span>
              )}
            </div>
          </>
        )}
      </section>

      <section className="vp-keypad-grid" aria-label="Keypad nominal">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            className="vp-keypad-btn"
            onClick={() => appendKeypadToken(digit)}
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          className="vp-keypad-btn vp-keypad-btn--triple"
          onClick={() => appendKeypadToken('000')}
        >
          000
        </button>

        <button
          type="button"
          className="vp-keypad-btn"
          onClick={() => appendKeypadToken('0')}
        >
          0
        </button>

        <button
          type="button"
          className="vp-keypad-btn vp-keypad-btn--back"
          aria-label="Hapus digit"
          onClick={() => appendKeypadToken('backspace')}
        >
          ⌫
        </button>
      </section>
    </div>
  );
}

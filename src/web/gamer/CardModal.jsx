import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";

import Button from 'web/cmn/button.jsx'

export default function CardModal({
  selectedCard,
  selectedFrom,
  selectedCardMeta,
  triggerRef,

  hasPrev,
  hasNext,
  isMaster,

  onClose,
  onPrev,
  onNext,
  onTrash,

  onTouchStart,
  onTouchEnd
}) {
  const closeRef = useRef(null);
  const modalRef = useRef(null);

  // Focus close button when modal opens
  useEffect(() => {
    if (selectedCard) {
      closeRef.current?.focus();
    }
  }, [selectedCard]);

  // Return focus to trigger when closing
  useEffect(() => {
    if (!selectedCard && triggerRef?.current) {
      triggerRef.current.focus();
    }
  }, [selectedCard, triggerRef]);

  // Focus trap: keep Tab cycling inside the modal
  const handleKeyDown = (e) => {
    if (e.key !== 'Tab') return;

    const modal = modalRef.current;
    if (!modal) return;

    const focusable = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  if (!selectedCard) return null;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        className={`modal-card card-${selectedCard.color}`}
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        aria-modal="true"
        aria-labelledby="card-modal-title"
      >
        {/* HEADER */}
        <div className="modal-header">
          <span id="card-modal-title">№{selectedCard.value}</span>

          <Button
            variant="green"
            className="modal-close"
            onClick={onClose}
            ref={closeRef}
            aria-label="Закрыть"
          >
            ✕
          </Button>
        </div>

        {/* BODY */}
        <div
          className="modal-body"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onMouseDown={onTouchStart}
          onMouseUp={onTouchEnd}
        >
          <div className="modal-markdown">
            <ReactMarkdown>
              {selectedCard.body ?? ""}
            </ReactMarkdown>
          </div>
        </div>

        {/* FOOTER */}
        <div className="modal-footer">
          <Button
            variant="wine"
            className={`nav-btn ${hasPrev ? "visible" : "hidden"}`}
            onClick={onPrev}
            disabled={!hasPrev}
          >
            <IconArrowLeft />
          </Button>

          {selectedFrom === "line" && isMaster && (
            <Button variant="wood"
              className="play-button"
              onClick={onTrash}
            >
              Сбросить эту
            </Button>
          )}

          <Button
            variant="wine"
            className={`nav-btn ${hasNext ? "visible" : "hidden"}`}
            onClick={onNext}
            disabled={!hasNext}
          >
            <IconArrowRight />
          </Button>
        </div>
      </div>
    </div>
  );
}

export const IconArrowLeft = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g transform="translate(1 0)">
      <path
        d="M14 6 L8 12 L14 18"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);

export const IconArrowRight = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <g transform="translate(-1 0)">
      <path
        d="M10 6 L16 12 L10 18"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);

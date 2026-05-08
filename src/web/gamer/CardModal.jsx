import ReactMarkdown from "react-markdown";

export default function CardModal({
  selectedCard,
  selectedFrom,
  selectedCardMeta,

  hasPrev,
  hasNext,

  onClose,
  onPrev,
  onNext,
  onPlay,

  onTouchStart,
  onTouchEnd
}) {
  if (!selectedCard) return null;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
    >
      <div
        className={`modal-card card-${selectedCard.color}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="modal-header">
          <span>№{selectedCard.value}</span>

          <button
            className="modal-close"
            onClick={onClose}
          >
            ✕
          </button>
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
          <button
            className={`nav-btn ${hasPrev ? "visible" : "hidden"}`}
            onClick={onPrev}
            disabled={!hasPrev}
          >
            <IconArrowLeft />
          </button>

          {selectedFrom === "hand" && (
            <button
              className="play-button"
              onClick={onPlay}
            >
              Сделать ход
            </button>
          )}

          <button
            className={`nav-btn ${hasNext ? "visible" : "hidden"}`}
            onClick={onNext}
            disabled={!hasNext}
          >
            <IconArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
}

const IconArrowLeft = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M15 6 L9 12 L15 18"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconArrowRight = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
  >
    <path
      d="M9 6 L15 12 L9 18"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
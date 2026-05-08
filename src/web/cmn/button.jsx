import './button.css'

export default function VictorianButton({
  children,
  onClick,
  variant = "wood",
  disabled = false,
  className = '',
  style = {}
}) {
  return (
    <button
      className={`victorian-btn ${variant} ${className}`}
      onClick={onClick}
      disabled={disabled}
      style={style}
    >
      <span className="victorian-btn-inner">
        {children}
      </span>

      {/* угловой декор */}
      <span className="corner tl" />
      <span className="corner tr" />
      <span className="corner bl" />
      <span className="corner br" />
    </button>
  );
}
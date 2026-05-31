import { forwardRef } from "react";
// oxlint-disable-next-line import/no-unassigned-import
import "./button.css";

const VictorianButton = forwardRef(
  (
    {
      children,
      onClick,
      variant = "wood",
      disabled = false,
      className = "",
      style = {},
    },
    ref,
  ) => {
    return (
      <button
        className={`victorian-btn ${variant} ${className}`}
        onClick={onClick}
        disabled={disabled}
        style={style}
        ref={ref}
      >
        <span className="victorian-btn-inner">{children}</span>

        {/* угловой декор */}
        <span className="corner tl" />
        <span className="corner tr" />
        <span className="corner bl" />
        <span className="corner br" />
      </button>
    );
  },
);

VictorianButton.displayName = "VictorianButton";

export default VictorianButton;

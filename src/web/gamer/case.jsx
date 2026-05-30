// oxlint-disable-next-line import/no-unassigned-import
import './case.css'

import { useState } from "react";

export default function CaseFileButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* BUTTON */}

      <button
        className="case-trigger"
        onClick={() => setOpen(true)}
      >
        <span className="case-trigger-top">
          CASE FILE
        </span>

        <span className="case-trigger-number">
          № 047
        </span>

      </button>

      {/* POPUP */}

      <CaseFilePopup
        open={open}
        onClose={() => setOpen(false)}
        caseNumber="047"
        title="The Missing Sapphire"
      >
        <p>
          Inspector notes indicate that the suspect
          was last seen near Baker Street shortly
          before midnight.
        </p>

        <p>
          Further investigation is required.
        </p>
      </CaseFilePopup>
    </>
  );
}

function CaseFilePopup({
  open,
  onClose,
  caseNumber = "047",
  title = "The Missing Sapphire",
  children
}) {
  if (!open) return null;

  return (
    <div
      className="case-overlay"
      onClick={onClose}
    >
      <div
        className="case-popup"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP BAR */}

        <div className="case-topline" />

        {/* STAMP */}

        <div className="case-stamp">
          CONFIDENTIAL
        </div>

        {/* HEADER */}

        <div className="case-header">

          <div className="case-label">
            CASE FILE №
          </div>

          <div className="case-number">
            {caseNumber}
          </div>

          <h1>
            {title}
          </h1>

          <div className="case-meta">
            Scotland Yard Archives
          </div>

        </div>

        {/* CONTENT */}

        <div className="case-content">
          {children}
        </div>

        {/* FOOTER */}

        <div className="case-footer">

          <div className="case-seal">
            Detective Bureau
          </div>

          <button
            className="case-close"
            onClick={onClose}
          >
            CLOSE FILE
          </button>

        </div>

      </div>
    </div>
  );
}

// oxlint-disable-next-line import/no-unassigned-import
import './case.css'

import { useState } from "react";
import ReactMarkdown from 'react-markdown';
import {Stars} from 'web/cmn/Stars.jsx';

export default function CaseFileButton({ gameData }) {
  const [open, setOpen] = useState(false);

  const title = gameData?.title ?? "CASE FILE";
  const description = gameData?.description ?? "";
  const info = gameData?.info ?? "";

  // commented out for now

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

      </button>

      {/* POPUP */}

      <CaseFilePopup
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        info={info}
        description={description}
        difficulty={gameData?.difficulty}
      />
    </>
  );
}

function CaseFilePopup({
  open,
  onClose,
  title = "CASE FILE",
  description = "",
  difficulty,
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
            CASE FILE
          </div>

          <h1>
            {title}
          </h1>
          {difficulty && <Stars count={difficulty} size={16} />}

        </div>

        {/* CONTENT */}

        <div className="case-content">
          {description ? (
            <ReactMarkdown>{description}</ReactMarkdown>
          ) : (
            <p>No description available.</p>
          )}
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

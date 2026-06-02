import { useState } from "react";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rulesMd from '../GAMEPLAY.md';

import './rules.css';

export default function RulesPopup({nickname}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* BUTTON */}
      <button
        className="rules-button"
        onClick={() => setOpen(true)}
      >
        ?
      </button>

      {/* POPUP */}
      {open && (
        <div
          className="rules-overlay"
          onClick={() => setOpen(false)}
        >
          <div className="rules-popup"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rules-popup-frame">
              <div className="rules-scroll">
                {/* HEADER */}
                <div className="rules-header">
                  <div className="rules-stamp">
                    RULES
                  </div>

                  <h1>
                    Правила игры
                  </h1>

                  {nickname && (
                    <div className="rules-subtitle">
                      "{nickname} & Co. Detective Bureau"
                    </div>
                  )}
                </div>

                {/* CONTENT */}
                <div className="rules-content">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw]}
                    components={{
                      h1: () => null,
                      h2: ({children}) => <h2>{children}</h2>,
                      table: ({children}) => (
                        <div style={{overflowX: 'auto', margin: '16px 0'}}>
                          <table style={{
                            width: '100%', borderCollapse: 'collapse',
                            fontSize: 17, fontFamily: '"Libre Baskerville", serif'
                          }}>
                            {children}
                          </table>
                        </div>
                      ),
                      th: ({children}) => (
                        <th style={{
                          border: '1px solid rgba(120,90,60,0.3)',
                          padding: '8px 12px', background: 'rgba(139,90,43,0.12)',
                          fontFamily: '"Cinzel", serif', fontSize: 13, letterSpacing: 1,
                          color: '#3f2f1e'
                        }}>{children}</th>
                      ),
                      td: ({children}) => (
                        <td style={{
                          border: '1px solid rgba(120,90,60,0.2)',
                          padding: '6px 12px'
                        }}>{children}</td>
                      ),
                      ul: ({children}) => (
                        <ul style={{paddingLeft: 24}}>{children}</ul>
                      ),
                      li: ({children}) => (
                        <li style={{marginBottom: 6}}>{children}</li>
                      ),
                      strong: ({children}) => (
                        <strong style={{color: '#4d3720'}}>{children}</strong>
                      ),
                      em: ({children}) => (
                        <em style={{color: '#7A5A3A'}}>{children}</em>
                      ),
                    }}
                  >
                    {rulesMd}
                  </ReactMarkdown>
                </div>

                {/* FOOTER */}
                <div className="rules-footer">
                  <button
                    className="rules-close"
                    onClick={() => setOpen(false)}
                  >
                    ЗАКРЫТЬ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

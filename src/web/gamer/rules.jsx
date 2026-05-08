import { useState } from "react";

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
                SAFETY MANUAL
              </div>

              <h1>
                Инструкция по ведению расследования
              </h1>

              <div className="rules-subtitle">
                “{nickname} & Co. Detective Bureau” 
              </div>
            </div>

            {/* CONTENT */}
            <div className="rules-content">
              <section>
                <h2>1. Цель расследования</h2>

                <p>
                  Установить виновного,
                  используя доступные улики,
                  дедукцию и наблюдение.
                </p>
              </section>

              <section>
                <h2>2. Ход игрока</h2>

                <ul>
                  <li>Изучите карты на столе</li>
                  <li>Выберите подходящую улику</li>
                  <li>Сделайте ход</li>
                  <li>Следите за реакцией оппонентов</li>
                </ul>
              </section>

              <section>
                <h2>3. Важные указания</h2>

                <div className="warning-box">
                  Не разглашайте содержимое
                  ваших карт посторонним лицам.
                </div>

                <div className="warning-box">
                  Любое совпадение фактов
                  может оказаться ложным следом.
                </div>
              </section>

              <section>
                <h2>4. Завершение дела</h2>

                <p>
                  Побеждает детектив,
                  сумевший первым восстановить
                  истинную картину событий.
                </p>
              </section>
            </div>

            {/* FOOTER */}
            <div className="rules-footer">
              <button
                className="rules-close"
                onClick={() => setOpen(false)}
              >
                ЗАКРЫТЬ ДОКУМЕНТ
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
import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Upload, FileText, Image, AlertCircle, Check, X, ArrowLeft, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import VictorianButton from 'web/cmn/button.jsx';
import { parseGameMd } from 'web/cmn/parseGameMd.js';
import { api_post } from 'azlib/api.mjs';
import { getGlobalUniqueCode } from 'azlib/common.mjs';

// допустимые форматы изображений
const ALLOWED_IMAGE_TYPES = ['image/svg+xml', 'image/png', 'image/jpeg'];
const ALLOWED_IMAGE_EXT = ['.svg', '.png', '.jpg', '.jpeg'];
const MAX_IMAGE_SIZE = 500 * 1024; // 500KB

const PHASE = {
  FORM: 'form',
  PARSING: 'parsing',
  PREVIEW: 'preview',
  CONFIRM: 'confirm',
  UPLOADING: 'uploading',
  DONE: 'done',
};

// проверка: запрос с локального адреса 127.0.0.0/8
function isLocalhost() {
  try {
    const h = window.location.hostname;
    if (h === 'localhost' || h === '127.0.0.1') return true;
    if (h.startsWith('127.')) {
      const parts = h.split('.');
      return parts.length === 4 && !isNaN(+parts[1]) && !isNaN(+parts[2]) && !isNaN(+parts[3]);
    }
    // также ::1 (IPv6 localhost)
    if (h === '::1' || h === '[::1]') return true;
  } catch {}
  return false;
}

// endpoint: авторизованные -> ext/user, отладка с localhost -> ext/anonymous
function uploadEndpoint(isAuth) {
  return isAuth
    ? '/ext/user/upload-game~save'
    : '/ext/anonymous/upload-game~save';
}

function checkImageType(file) {
  const ext = '.' + file.name.split('.').pop().toLowerCase();
  if (ALLOWED_IMAGE_EXT.includes(ext)) return true;
  return ALLOWED_IMAGE_TYPES.includes(file.type);
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function GameUpload() {
  const navigate = useNavigate();
  const { auth } = useOutletContext();
  const isAuth = !!auth?.uinfo?.login;

  const [phase, setPhase] = useState(PHASE.FORM);
  const [mdFile, setMdFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);

  const [imageDataUrl, setImageDataUrl] = useState('');
  const [errors, setErrors] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [parseResult, setParseResult] = useState(null);
  const [gameKey, setGameKey] = useState('');

  const genGameKey = useCallback(() => {
    const code = getGlobalUniqueCode();
    setGameKey('game-' + code.replace(/\./g, '-'));
  }, []);

  useEffect(() => {
    genGameKey();
  // только один раз при монтировании
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [uploadError, setUploadError] = useState('');

  const mdRef = useRef(null);
  const imgRef = useRef(null);

  // убирать ошибки "не выбран" при выборе файла
  useEffect(() => {
    if (mdFile) {
      setErrors(prev => prev.filter(e => e !== 'Не выбран файл с описанием игры'));
    }
  }, [mdFile]);
  useEffect(() => {
    if (imageFile) {
      setErrors(prev => prev.filter(e => e !== 'Не выбрана картинка-иконка игры'));
    }
  }, [imageFile]);

  const validate = useCallback(() => {
    const errs = [];
    if (!mdFile) {
      errs.push('Не выбран файл с описанием игры');
    } else if (!mdFile.name.toLowerCase().endsWith('.md')) {
      errs.push('Файл должен иметь расширение .md');
    }
    if (!imageFile) {
      errs.push('Не выбрана картинка-иконка игры');
    } else if (!checkImageType(imageFile)) {
      errs.push('Недопустимый формат изображения. Допустимы: SVG, PNG, JPG');
    } else if (imageFile.size > MAX_IMAGE_SIZE) {
      errs.push(`Размер изображения ${formatFileSize(imageFile.size)} превышает лимит 500 КБ`);
    }
    return errs;
  }, [mdFile, imageFile]);

  const readMdFile = useCallback((file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Ошибка чтения файла описания'));
      reader.readAsText(file);
    });
  }, []);

  const readImageFile = useCallback((file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Ошибка чтения файла изображения'));
      reader.readAsDataURL(file);
    });
  }, []);

  const handleSubmit = useCallback(async () => {
    const validationErrors = validate();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors([]);
    setPhase(PHASE.PARSING);
    try {
      const md = await readMdFile(mdFile);
      const imgDataUrl = await readImageFile(imageFile);
      setImageDataUrl(imgDataUrl);
      const result = parseGameMd(md);
      setParseResult(result);
      setWarnings(result.warnings || []);
      setPhase(PHASE.PREVIEW);
    } catch (e) {
      setErrors([e.message]);
      setPhase(PHASE.FORM);
    }
  }, [mdFile, imageFile, validate, readMdFile, readImageFile]);

  const handleNextToConfirm = useCallback(() => {
    setPhase(PHASE.CONFIRM);
  }, []);

  const handleUpload = useCallback(async () => {
    if (!parseResult?.game || !gameKey.trim()) return;
    setPhase(PHASE.UPLOADING);
    setUploadError('');
    try {
      const gameData = {
        ...parseResult.game,
        icon_data: imageDataUrl,
      };
      await api_post(uploadEndpoint(isAuth), {
        key: gameKey.trim(),
        game: gameData,
      });
      setPhase(PHASE.DONE);
    } catch (e) {
      setUploadError(e.message || 'Ошибка при загрузке на сервер');
      setPhase(PHASE.CONFIRM);
    }
  }, [parseResult, gameKey, imageDataUrl, isAuth]);

  const handleReset = useCallback(() => {
    setMdFile(null);
    setImageFile(null);
    setImageDataUrl('');
    setErrors([]);
    setWarnings([]);
    setParseResult(null);
    genGameKey();
    setUploadError('');
    setPhase(PHASE.FORM);
    if (mdRef.current) mdRef.current.value = '';
    if (imgRef.current) imgRef.current.value = '';
  }, [genGameKey]);

  // проверка доступа: авторизация ИЛИ localhost
  const localOk = isLocalhost();
  const canUpload = isAuth || localOk;

  if (!canUpload) {
    return (
      <main style={{
        maxWidth: 500, minWidth: 350, width: '100vw', minHeight: '100vh',
        padding: '2em 1em', boxSizing: 'border-box', margin: '0 auto',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        color: '#e8dcc8',
      }}>
        <AlertCircle size={48} style={{ marginBottom: 16, opacity: 0.6 }} />
        <h2 style={{ fontFamily: 'Cinzel, serif', fontSize: 20, marginBottom: 12, textAlign: 'center' }}>
          Необходима авторизация
        </h2>
        <p style={{ textAlign: 'center', color: '#b8a88a', marginBottom: 24 }}>
          Загружать игры могут только авторизованные пользователи.
        </p>
        <VictorianButton onClick={() => navigate('/login')} variant="wood">
          Войти
        </VictorianButton>
      </main>
    );
  }

  if (phase === PHASE.DONE) {
    return (
      <main style={{
        maxWidth: 500, minWidth: 350, width: '100vw', minHeight: '100vh',
        padding: '2em 1em', boxSizing: 'border-box', margin: '0 auto',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        color: '#e8dcc8',
      }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%',
          background: 'rgba(60,120,60,0.3)',
          border: '2px solid rgba(60,180,60,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 20,
        }}>
          <Check size={40} style={{ color: '#6c6' }} />
        </div>
        <h2 style={{ fontFamily: 'Cinzel, serif', fontSize: 22, marginBottom: 8 }}>
          Игра загружена!
        </h2>
        <p style={{ color: '#b8a88a', marginBottom: 24, textAlign: 'center' }}>
          Игра &quot;{parseResult?.game?.title || gameKey}&quot; успешно добавлена в каталог.
        </p>
        {!isAuth && localOk && (
          <p style={{ fontSize: 11, color: '#888', textAlign: 'center', marginBottom: 16 }}>
            Режим отладки (localhost) — игра сохранена локально
          </p>
        )}
        <div style={{ display: 'flex', gap: 12 }}>
          <VictorianButton onClick={() => navigate('/aviable')} variant="wood">
            К списку игр
          </VictorianButton>
          <VictorianButton onClick={handleReset} variant="green">
            Загрузить ещё
          </VictorianButton>
        </div>
      </main>
    );
  }

  return (
    <main style={{
      maxWidth: 600, minWidth: 350, width: '100vw', minHeight: '100vh',
      padding: '1em 1em 2em', boxSizing: 'border-box', margin: '0 auto',
      color: '#e8dcc8',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <VictorianButton
          onClick={() => {
            if (phase === PHASE.CONFIRM) { setPhase(PHASE.PREVIEW); return; }
            if (phase === PHASE.PREVIEW) { handleReset(); return; }
            navigate(-1);
          }}
          variant="green"
          style={{ minHeight: 36, fontSize: 13, padding: '4px 12px', minWidth: 'auto' }}
        >
          ← Назад
        </VictorianButton>
        <h1 style={{ fontFamily: 'Cinzel, serif', fontSize: 20, margin: 0 }}>
          {phase === PHASE.CONFIRM ? 'Подтверждение' : 'Загрузка игры'}
        </h1>
      </div>

      <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
        <StepDot active={phase === PHASE.FORM || phase === PHASE.PARSING} done={phase !== PHASE.FORM && phase !== PHASE.PARSING} label="Форма" />
        <StepLine active={phase === PHASE.PREVIEW || phase === PHASE.CONFIRM || phase === PHASE.UPLOADING} />
        <StepDot active={phase === PHASE.PREVIEW} done={phase === PHASE.CONFIRM || phase === PHASE.UPLOADING} label="Просмотр" />
        <StepLine active={phase === PHASE.CONFIRM || phase === PHASE.UPLOADING} />
        <StepDot active={phase === PHASE.CONFIRM || phase === PHASE.UPLOADING} done={phase === PHASE.DONE} label="Загрузка" />
      </div>

      {!isAuth && localOk && (
        <div style={{
          marginBottom: 16, padding: '8px 14px', borderRadius: 6,
          background: 'rgba(100,160,240,0.1)', border: '1px solid rgba(100,160,240,0.25)',
          fontSize: 12, color: '#8ab',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <AlertCircle size={14} />
          <span>Режим отладки (localhost). Игра будет сохранена без авторизации.</span>
        </div>
      )}

      {(phase === PHASE.FORM || phase === PHASE.PARSING) && (
        <UploadForm
          mdFile={mdFile} setMdFile={setMdFile}
          imageFile={imageFile} setImageFile={setImageFile}
          gameKey={gameKey}
          mdRef={mdRef} imgRef={imgRef}
          errors={errors}
          handleSubmit={handleSubmit}
          isParsing={phase === PHASE.PARSING}
        />
      )}

      {(phase === PHASE.PREVIEW) && parseResult && (
        <PreviewPanel
          parseResult={parseResult}
          imageDataUrl={imageDataUrl}
          gameKey={gameKey}
          warnings={warnings}
          onNext={handleNextToConfirm}
          onBack={handleReset}
        />
      )}

      {(phase === PHASE.CONFIRM || phase === PHASE.UPLOADING) && parseResult && (
        <ConfirmPanel
          parseResult={parseResult}
          imageDataUrl={imageDataUrl}
          gameKey={gameKey}
          imageName={imageFile?.name}
          mdName={mdFile?.name}
          imageSize={imageFile?.size}
          mdSize={mdFile?.size}
          uploadError={uploadError}
          isUploading={phase === PHASE.UPLOADING}
          onUpload={handleUpload}
          onBack={() => setPhase(PHASE.PREVIEW)}
          isAuth={isAuth}
        />
      )}
    </main>
  );
}

// ============================================================
// ШАГИ ИНДИКАТОРА
// ============================================================
function StepDot({ active, done, label }) {
  const bg = done ? '#6c6' : active ? '#c4a56e' : 'rgba(255,255,255,0.1)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <div style={{
        width: 12, height: 12, borderRadius: '50%',
        background: bg,
        border: `2px solid ${active && !done ? '#c4a56e' : 'transparent'}`,
        transition: 'background 0.3s',
      }} />
      <span style={{ fontSize: 9, color: active ? '#c4a56e' : '#666', whiteSpace: 'nowrap' }}>{label}</span>
    </div>
  );
}
function StepLine({ active }) {
  return (
    <div style={{ flex: 1, height: 2, background: active ? 'rgba(180,140,80,0.3)' : 'rgba(255,255,255,0.06)', alignSelf: 'center', marginBottom: 12 }} />
  );
}

// ============================================================
// ФОРМА
// ============================================================
function UploadForm({ mdFile, setMdFile, imageFile, setImageFile, gameKey, mdRef, imgRef, errors, handleSubmit, isParsing }) {
  return (
    <div style={{ background: 'rgba(25,20,15,0.85)', border: '1px solid rgba(180,140,80,0.3)', borderRadius: 8, padding: '1.5em' }}>
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#c4a56e', fontFamily: 'Cinzel, serif', letterSpacing: 1 }}>Ключ игры</label>
        <input type="text" value={gameKey} readOnly
          style={{ width: '100%', padding: '10px 12px', boxSizing: 'border-box', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(180,140,80,0.2)', borderRadius: 6, color: '#b8a88a', fontSize: 14, outline: 'none', fontFamily: 'monospace' }} />
        <div style={{ fontSize: 11, color: '#888', marginTop: 4 }}>Автоматически сгенерирован. Используется как URL и имя файла.</div>
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#c4a56e', fontFamily: 'Cinzel, serif', letterSpacing: 1 }}>Файл описания игры *</label>
        <FileDropZone accept=".md" label="Перетащите файл сюда или нажмите для выбора" icon={<FileText size={24} />}
          selectedFile={mdFile} onFileSelect={setMdFile} inputRef={mdRef} disabled={isParsing} />
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: '#c4a56e', fontFamily: 'Cinzel, serif', letterSpacing: 1 }}>Иконка игры * (SVG/PNG/JPG, до 500 КБ)</label>
        <FileDropZone accept=".svg,.png,.jpg,.jpeg" label="Перетащите иконку сюда или нажмите для выбора" icon={<Image size={24} />}
          selectedFile={imageFile} onFileSelect={setImageFile} inputRef={imgRef} disabled={isParsing} />
        {imageFile && !checkImageType(imageFile) && <div style={{ color: '#e0716b', fontSize: 12, marginTop: 4 }}>Недопустимый формат. Допустимы: SVG, PNG, JPG</div>}
        {imageFile && imageFile.size > MAX_IMAGE_SIZE && <div style={{ color: '#e0716b', fontSize: 12, marginTop: 4 }}>Размер {formatFileSize(imageFile.size)} превышает лимит 500 КБ</div>}
      </div>
      {errors.length > 0 && (
        <div style={{ marginBottom: 16, padding: 12, borderRadius: 6, background: 'rgba(200,60,60,0.15)', border: '1px solid rgba(200,60,60,0.3)' }}>
          {errors.map((err, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: i < errors.length - 1 ? 6 : 0 }}>
              <X size={14} style={{ color: '#e0716b', marginTop: 2, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#e0716b' }}>{err}</span>
            </div>
          ))}
        </div>
      )}
      <VictorianButton onClick={handleSubmit} disabled={isParsing} variant="gold" style={{ width: '100%', textAlign: 'center' }}>
        {isParsing ? (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Spinner /> Парсинг…</span>
        ) : (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Upload size={18} /> Проверить и предпросмотреть</span>
        )}
      </VictorianButton>
    </div>
  );
}

// ============================================================
// ДРОП-ЗОНА
// ============================================================
function FileDropZone({ accept, label, icon, selectedFile, onFileSelect, inputRef, disabled }) {
  const [dragOver, setDragOver] = useState(false);
  const handleDragOver = (e) => { e.preventDefault(); e.stopPropagation(); if (!disabled) setDragOver(true); };
  const handleDragLeave = (e) => { e.preventDefault(); e.stopPropagation(); setDragOver(false); };
  const handleDrop = (e) => { e.preventDefault(); e.stopPropagation(); setDragOver(false); if (!disabled) { const file = e.dataTransfer.files[0]; if (file) onFileSelect(file); } };
  const handleClick = () => { if (!disabled) inputRef.current?.click(); };
  return (
    <div onClick={handleClick} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
      style={{ border: `2px dashed ${dragOver ? 'rgba(180,140,80,0.8)' : selectedFile ? 'rgba(60,180,60,0.4)' : 'rgba(180,140,80,0.25)'}`, borderRadius: 8, padding: '20px 16px', textAlign: 'center',
        cursor: disabled ? 'default' : 'pointer', transition: 'border-color 0.2s, background 0.2s', background: dragOver ? 'rgba(180,140,80,0.1)' : selectedFile ? 'rgba(60,180,60,0.05)' : 'transparent' }}>
      <input ref={inputRef} type="file" accept={accept} style={{ display: 'none' }} disabled={disabled}
        onChange={(e) => { if (e.target.files[0]) onFileSelect(e.target.files[0]); }} />
      {selectedFile ? (
        <div>
          <div style={{ color: '#6c6', marginBottom: 4 }}><Check size={20} style={{ display: 'inline' }} /></div>
          <div style={{ fontSize: 14, color: '#e8dcc8', fontWeight: 600 }}>{selectedFile.name}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{formatFileSize(selectedFile.size)}</div>
        </div>
      ) : (
        <div>
          <div style={{ color: 'rgba(180,140,80,0.5)', marginBottom: 8 }}>{icon}</div>
          <div style={{ fontSize: 13, color: '#b8a88a' }}>{label}</div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// ПАНЕЛЬ ПРЕДПРОСМОТРА
// ============================================================
function PreviewPanel({ parseResult, imageDataUrl, gameKey, warnings, onNext, onBack }) {
  const game = parseResult.game;
  const hasErrors = parseResult.errors.length > 0;
  const rounds = useMemo(() => {
    if (!game?.cards) return [];
    return [1,2,3,4,5].map(r => ({ round: r, cards: game.cards.slice((r-1)*5, r*5) }));
  }, [game?.cards]);
  const extraValues = useMemo(() => game?.extra || [], [game]);
  return (
    <div>
      {game && imageDataUrl && (
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16, padding: 16, background: 'rgba(25,20,15,0.85)', border: '1px solid rgba(180,140,80,0.3)', borderRadius: 8 }}>
          <img src={imageDataUrl} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 4, border: '2px solid rgba(180,140,80,0.3)' }} />
          <div>
            <div style={{ fontFamily: 'Cinzel, serif', fontSize: 18, fontWeight: 600 }}>{game.title || '—'}</div>
            <div style={{ fontSize: 12, color: '#b8a88a', marginTop: 2 }}>{game.info}</div>
            <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>Сложность: {game.difficulty ?? '?'}/5 · Карт: {game.cards?.length ?? 0} · Вопросов: {game.questions?.length ?? 0}</div>
            <div style={{ fontSize: 11, color: '#666', marginTop: 1 }}>Ключ: {gameKey}</div>
          </div>
        </div>
      )}
      {warnings.length > 0 && (
        <SectionBox kind="warning" title="Предупреждения при парсинге:" style={{ marginBottom: 12 }}>
          {warnings.map((w, i) => <div key={i} style={{ fontSize: 12, color: '#b8a88a', marginBottom: 2 }}>Строка {w.line}: {w.text}</div>)}
        </SectionBox>
      )}
      {hasErrors && (
        <SectionBox kind="error" title="Ошибки при парсинге:" style={{ marginBottom: 12 }}>
          {parseResult.errors.map((e, i) => <div key={i} style={{ fontSize: 12, color: '#e0716b', marginBottom: 2 }}>{e.line ? `Строка ${e.line}: ` : ''}{e.text}</div>)}
        </SectionBox>
      )}
      {game && (
        <>
          <SectionBox title="Описание" icon="📜" style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 14, color: '#e8dcc8', lineHeight: 1.6, maxHeight: 300, overflowY: 'auto', padding: '8px 12px', background: 'rgba(255,248,235,0.06)', borderRadius: 4, border: '1px solid rgba(180,140,80,0.12)' }}>
              <ReactMarkdown>{game.description || '*Описание не задано*'}</ReactMarkdown>
            </div>
          </SectionBox>
          <SectionBox title={`Вопросы (${game.questions?.length ?? 0})`} icon="❓" style={{ marginBottom: 12 }}>
            <QuestionsPreview questions={game.questions || []} />
          </SectionBox>
          <SectionBox title={`Карты (${game.cards?.length ?? 0})`} icon="🃏" style={{ marginBottom: 12 }}>
            <CardsPreview rounds={rounds} extraValues={extraValues} />
          </SectionBox>
          {game.revelation && (
            <SectionBox title="Разгадка" icon="🔍" style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 14, color: '#e8dcc8', lineHeight: 1.6, maxHeight: 300, overflowY: 'auto', padding: '8px 12px', background: 'rgba(255,248,235,0.06)', borderRadius: 4, border: '1px solid rgba(180,140,80,0.12)' }}>
                <ReactMarkdown>{game.revelation}</ReactMarkdown>
              </div>
            </SectionBox>
          )}
        </>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <VictorianButton onClick={onBack} variant="green" style={{ flex: 1, textAlign: 'center' }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><ArrowLeft size={16} /> Начать заново</span>
        </VictorianButton>
        {!hasErrors && (
          <VictorianButton onClick={onNext} variant="gold" style={{ flex: 1, textAlign: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>Продолжить <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} /></span>
          </VictorianButton>
        )}
      </div>
    </div>
  );
}

// ============================================================
// ПАНЕЛЬ ПОДТВЕРЖДЕНИЯ
// ============================================================
function ConfirmPanel({ parseResult, imageDataUrl, gameKey, imageName, mdName, imageSize, mdSize, uploadError, isUploading, onUpload, onBack, isAuth }) {
  const game = parseResult.game;
  const [confirmed, setConfirmed] = useState(false);
  const stats = useMemo(() => {
    if (!game) return {};
    const totalCards = game.cards?.length ?? 0;
    const extraCount = game.extra?.length ?? 0;
    const questionsCount = game.questions?.length ?? 0;
    const correctCount = game.questions?.reduce((sum, q) => sum + (q.correct?.length ?? 0), 0) ?? 0;
    return { totalCards, extraCount, questionsCount, correctCount };
  }, [game]);

  return (
    <div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16, padding: 16, background: 'rgba(25,20,15,0.85)', border: '1px solid rgba(180,140,80,0.3)', borderRadius: 8 }}>
        <img src={imageDataUrl} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 4, border: '2px solid rgba(180,140,80,0.3)' }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'Cinzel, serif', fontSize: 16, fontWeight: 600 }}>{game?.title || '—'}</div>
          <div style={{ fontSize: 11, color: '#b8a88a', marginTop: 1 }}>Ключ: <strong>{gameKey}</strong></div>
        </div>
      </div>

      <SectionBox title="Файлы" icon="📁" style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 13, lineHeight: 1.8 }}>
          <div><span style={{ color: '#888' }}>Описание:</span> {mdName} <span style={{ color: '#666', fontSize: 11 }}>({mdSize ? formatFileSize(mdSize) : '—'})</span></div>
          <div><span style={{ color: '#888' }}>Иконка:</span> {imageName} <span style={{ color: '#666', fontSize: 11 }}>({imageSize ? formatFileSize(imageSize) : '—'})</span></div>
        </div>
      </SectionBox>

      <SectionBox title="Содержимое игры" icon="📊" style={{ marginBottom: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', fontSize: 13 }}>
          <div><span style={{ color: '#888' }}>Карт всего:</span> <strong>{stats.totalCards}</strong></div>
          <div><span style={{ color: '#888' }}>Лишних карт:</span> <strong style={{ color: '#e07070' }}>{stats.extraCount}</strong></div>
          <div><span style={{ color: '#888' }}>Вопросов:</span> <strong>{stats.questionsCount}</strong></div>
          <div><span style={{ color: '#888' }}>Правильных ответов:</span> <strong style={{ color: '#6c6' }}>{stats.correctCount}</strong></div>
        </div>
        {stats.totalCards > 0 && stats.totalCards !== 25 && (
          <div style={{ marginTop: 8, fontSize: 12, color: '#e0716b', display: 'flex', alignItems: 'center', gap: 4 }}>
            <AlertCircle size={12} /> Количество карт ({stats.totalCards}) отличается от стандарта (25)
          </div>
        )}
        {stats.questionsCount > 0 && stats.questionsCount !== 5 && (
          <div style={{ marginTop: 4, fontSize: 12, color: '#e0716b', display: 'flex', alignItems: 'center', gap: 4 }}>
            <AlertCircle size={12} /> Количество вопросов ({stats.questionsCount}) отличается от стандарта (5)
          </div>
        )}
      </SectionBox>

      {!isAuth && (
        <SectionBox title="Режим отладки" icon="⚙️" style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 12, color: '#8ab', lineHeight: 1.5 }}>
            Игра будет сохранена через <strong>anonymous-эндпоинт</strong> без проверки авторизации.
            Доступно только с localhost (127.0.0.0/8).
          </div>
        </SectionBox>
      )}

      <div style={{ marginBottom: 12, padding: 12, borderRadius: 6, background: confirmed ? 'rgba(60,180,60,0.08)' : 'rgba(180,140,80,0.06)',
        border: `1px solid ${confirmed ? 'rgba(60,180,60,0.25)' : 'rgba(180,140,80,0.2)'}`, cursor: 'pointer', userSelect: 'none' }}
        onClick={() => { if (!isUploading) setConfirmed(!confirmed); }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 20, height: 20, borderRadius: 4, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: confirmed ? 'rgba(60,180,60,0.3)' : 'rgba(255,255,255,0.08)', border: `2px solid ${confirmed ? '#6c6' : 'rgba(255,255,255,0.2)'}`, transition: 'all 0.2s' }}>
            {confirmed && <Check size={14} style={{ color: '#6c6' }} />}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: confirmed ? '#8f8' : '#e8dcc8' }}>Я подтверждаю загрузку игры</div>
            <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>Игра будет добавлена в общий каталог и станет доступна всем игрокам</div>
          </div>
        </div>
      </div>

      {uploadError && (
        <SectionBox kind="error" title="Ошибка загрузки" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={14} style={{ color: '#e0716b' }} />
            <span style={{ fontSize: 13, color: '#e0716b' }}>{uploadError}</span>
          </div>
        </SectionBox>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <VictorianButton onClick={onBack} variant="green" style={{ flex: 1, textAlign: 'center' }} disabled={isUploading}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><ArrowLeft size={16} /> Вернуться к просмотру</span>
        </VictorianButton>
        <VictorianButton onClick={onUpload} variant="gold" style={{ flex: 1, textAlign: 'center' }} disabled={!confirmed || isUploading}>
          {isUploading ? (
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Spinner /> Загрузка…</span>
          ) : (
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><Send size={16} /> Загрузить игру</span>
          )}
        </VictorianButton>
      </div>
    </div>
  );
}

// ============================================================
// КОНТЕЙНЕР СЕКЦИИ
// ============================================================
function SectionBox({ title, icon, children, kind, style: extStyle }) {
  const isError = kind === 'error';
  const isWarning = kind === 'warning';
  const borderColor = isError ? 'rgba(200,60,60,0.3)' : isWarning ? 'rgba(180,140,80,0.25)' : 'rgba(180,140,80,0.2)';
  const titleColor = isError ? '#e0716b' : '#c4a56e';
  return (
    <div style={{ border: `1px solid ${borderColor}`, borderRadius: 8, background: isError ? 'rgba(200,60,60,0.1)' : isWarning ? 'rgba(180,140,80,0.08)' : 'rgba(25,20,15,0.8)', overflow: 'hidden', ...extStyle }}>
      {title && (
        <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(180,140,80,0.12)', background: isError ? 'rgba(200,60,60,0.06)' : isWarning ? 'rgba(180,140,80,0.06)' : 'rgba(180,140,80,0.05)' }}>
          <span style={{ fontFamily: 'Cinzel, serif', fontSize: 13, fontWeight: 600, color: titleColor, letterSpacing: 1 }}>{icon && <span style={{ marginRight: 6 }}>{icon}</span>}{title}</span>
        </div>
      )}
      <div style={{ padding: '10px 14px' }}>{children}</div>
    </div>
  );
}

// ============================================================
// ВОПРОСЫ
// ============================================================
function QuestionsPreview({ questions }) {
  if (!questions || questions.length === 0) return <div style={{ padding: 12, textAlign: 'center', color: '#888' }}>Нет вопросов</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {questions.map((q, qi) => (
        <div key={qi} style={{ background: 'rgba(0,0,0,0.2)', borderRadius: 6, padding: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(180,140,80,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#c4a56e' }}>Q{qi + 1}</span>
            <span style={{ fontSize: 14, color: '#f7f1e7', lineHeight: 1.4 }}>{q.text}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {q.options.map((opt, oi) => {
              const isCorrect = q.correct.includes(oi);
              return (
                <div key={oi} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px', borderRadius: 4, background: isCorrect ? 'rgba(60,180,60,0.12)' : 'rgba(255,255,255,0.03)', border: `1px solid ${isCorrect ? 'rgba(60,180,60,0.3)' : 'rgba(255,255,255,0.05)'}` }}>
                  <span style={{ width: 16, height: 16, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isCorrect ? 'rgba(60,180,60,0.3)' : 'rgba(255,255,255,0.08)', fontSize: 9, fontWeight: 700, color: isCorrect ? '#6c6' : '#666' }}>{isCorrect ? '✓' : ''}</span>
                  <span style={{ fontSize: 12, color: isCorrect ? '#8f8' : '#d8d0c8', fontWeight: isCorrect ? 600 : 400 }}>{opt}{isCorrect && <span style={{ fontSize: 10, color: '#6c6', marginLeft: 4 }}>(верно)</span>}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// КАРТЫ
// ============================================================
function CardsPreview({ rounds, extraValues }) {
  if (!rounds || rounds.length === 0) return <div style={{ padding: 12, textAlign: 'center', color: '#888' }}>Нет карт</div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {rounds.map(({ round, cards }) => (
        <div key={round} style={{ background: 'rgba(0,0,0,0.2)', borderRadius: 6, border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
          <div style={{ padding: '8px 12px', background: 'rgba(180,140,80,0.08)', borderBottom: '1px solid rgba(180,140,80,0.12)' }}>
            <span style={{ fontFamily: 'Cinzel, serif', fontSize: 12, fontWeight: 600, color: '#c4a56e', letterSpacing: 1 }}>Ход {round} <span style={{ fontSize: 10, color: '#888', fontWeight: 400, marginLeft: 6 }}>(карты {round * 5 - 4}–{round * 5})</span></span>
          </div>
          <div style={{ padding: '6px 8px' }}>
            {cards.map((card, ci) => {
              const cardValue = card.value ?? (round * 5 - 4 + ci);
              const isExtra = extraValues.includes(cardValue);
              return (
                <div key={ci} style={{ padding: '8px 10px', marginBottom: 4, borderRadius: 4, background: isExtra ? 'rgba(180,60,60,0.08)' : 'rgba(255,255,255,0.02)', border: `1px solid ${isExtra ? 'rgba(180,60,60,0.3)' : 'rgba(255,255,255,0.04)'}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#888', fontFamily: 'monospace' }}>#{cardValue}</span>
                    {isExtra && <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: 1, padding: '1px 5px', borderRadius: 2, background: 'rgba(180,60,60,0.2)', color: '#e07070', textTransform: 'uppercase' }}>Лишняя</span>}
                  </div>
                  <div style={{ fontSize: 12, color: '#e8dcc8', lineHeight: 1.5, maxHeight: 100, overflow: 'hidden' }}><ReactMarkdown>{card.body || ''}</ReactMarkdown></div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// СПИННЕР
// ============================================================
function Spinner() {
  return <span style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />;
}

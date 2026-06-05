/**
 * Parse game definition from markdown (GAME-SPEC.md format).
 * @param {string} md - raw markdown string
 * @returns {{
 *   game: object|null,
 *   errors: Array<{line:number, text:string}>,
 *   warnings: Array<{line:number, text:string}>
 * }}
 */
const lineAt = idx => idx + 1; // 1-based line numbers

export function parseGameMd(md) {
  const errors = [];
  const warnings = [];
  const lines = md.split('\n');

  /** addError */
  const addError = (lineIdx, text) => errors.push({ line: lineAt(lineIdx), text });
  const addWarning = (lineIdx, text) => warnings.push({ line: lineAt(lineIdx), text });

  const game = {};

  // ===================================================================
  // 1. YAML frontmatter
  // ===================================================================
  if (lines.length === 0 || lines[0].trim() !== '---') {
    addError(0, 'Файл должен начинаться с `---` (YAML frontmatter)');
    return { game: null, errors, warnings };
  }

  let i = 1;
  let fmEnd = -1;
  while (i < lines.length) {
    if (lines[i].trim() === '---') { fmEnd = i; break; }
    i++;
  }
  if (fmEnd === -1) {
    addError(0, 'Не найден закрывающий `---` frontmatter');
    return { game: null, errors, warnings };
  }

  // Parse YAML lines
  for (let j = 1; j < fmEnd; j++) {
    const raw = lines[j];
    const trimmed = raw.trim();

    // skip empty and comments
    if (trimmed === '' || trimmed.startsWith('#')) continue;

    const kv = raw.match(/^([\p{L}\p{N}_]+):\s*(.*)/u);
    if (!kv) {
      addWarning(j, `Не удалось распознать строку frontmatter: "${trimmed}"`);
      continue;
    }

    const k = kv[1];
    let v = kv[2].trim();

    // strip trailing YAML comment (only if there's a value before it)
    if (v !== '') {
      const commentIdx = v.indexOf(' #');
      if (commentIdx !== -1) v = v.slice(0, commentIdx).trim();
    }

    const fieldMap = {
      difficulty: 'difficulty', сложность: 'difficulty',
      title: 'title', название: 'title',
      info: 'info', аннотация: 'info',
    };
    const fname = fieldMap[k];
    if (!fname) {
      addWarning(j, `Неизвестное поле frontmatter: "${k}"`);
      continue;
    }
    if (fname === 'difficulty') {
      const num = parseInt(v, 10);
      if (isNaN(num)) {
        addError(j, `Поле ${k}: ожидается число, получено "${v}"`);
      } else if (num < 1 || num > 5) {
        addError(j, `Поле ${k}: значение ${num} вне диапазона 1–5`);
      } else {
        game.difficulty = num;
        game._line_difficulty = j;
      }
    } else if (fname === 'title') {
      if (v.length > 30) {
        addError(j, `Поле ${k}: ${v.length} символов, макс. 30`);
      }
      game.title = v;
      game._line_title = j;
    } else if (fname === 'info') {
      if (v.length > 240) {
        addError(j, `Поле ${k}: ${v.length} символов, макс. 240`);
      }
      game.info = v;
      game._line_info = j;
    }
  }

  // required fields check
  if (!game.title) addError(game._line_title ?? -1, 'Обязательное поле "название" не заполнено');
  if (!game.info) addError(game._line_info ?? -1, 'Обязательное поле "аннотация" не заполнено');
  if (game.difficulty === undefined) addError(game._line_difficulty ?? -1, 'Обязательное поле "сложность" не заполнено или содержит некорректное значение');

  // ===================================================================
  // 2. Sections
  // ===================================================================
  const bodyStart = fmEnd + 1;
  const sectionHeadRe = /^##\s+(.+)$/;
  const sections = []; // [{heading, bodyStartIdx, bodyEndIdx}]
  let secStart = -1;
  let secHeading = '';

  for (let j = bodyStart; j < lines.length; j++) {
    const m = lines[j].match(sectionHeadRe);
    if (m) {
      if (secStart !== -1) {
        sections.push({ heading: secHeading, bodyStartIdx: secStart, bodyEndIdx: j - 1 });
      }
      secHeading = m[1].trim();
      secStart = j + 1;
    }
  }
  if (secStart !== -1) {
    sections.push({ heading: secHeading, bodyStartIdx: secStart, bodyEndIdx: lines.length - 1 });
  }

  // section name → normalized mapping
  const secMap = {
    'описание': 'description',
    'разгадка': 'revelation',
    'вопросы': 'questions',
    'карты': 'cards',
  };

  const foundSections = {};
  for (const sec of sections) {
    const norm = sec.heading.toLowerCase();
    const mapped = secMap[norm];
    if (!mapped) {
      addWarning(sec.bodyStartIdx - 1, `Неизвестная секция "${sec.heading}"`);
      continue;
    }
    if (foundSections[mapped]) {
      addError(sec.bodyStartIdx - 1, `Дублирующаяся секция "${sec.heading}"`);
      continue;
    }
    foundSections[mapped] = sec;
  }

  // Required sections
  const sDescription = foundSections.description;
  const sQuestions = foundSections.questions;
  const sCards = foundSections.cards;

  if (!sDescription) addError(bodyStart, 'Отсутствует обязательная секция "## Описание"');
  if (!sQuestions) addError(bodyStart, 'Отсутствует обязательная секция "## Вопросы"');
  if (!sCards) addError(bodyStart, 'Отсутствует обязательная секция "## Карты"');

  // ===================================================================
  // 3. Description
  // ===================================================================
  if (sDescription) {
    const descLines = [];
    for (let j = sDescription.bodyStartIdx; j <= sDescription.bodyEndIdx; j++) {
      descLines.push(lines[j]);
    }
    game.description = descLines.join('\n').trim();
  }

  // ===================================================================
  // 4. Revelation (optional)
  // ===================================================================
  if (foundSections.revelation) {
    const revLines = [];
    const s = foundSections.revelation;
    for (let j = s.bodyStartIdx; j <= s.bodyEndIdx; j++) {
      revLines.push(lines[j]);
    }
    game.revelation = revLines.join('\n').trim();
  }

  // ===================================================================
  // 5. Questions
  // ===================================================================
  if (sQuestions) {
    game.questions = parseQuestionsSection(lines, sQuestions.bodyStartIdx, sQuestions.bodyEndIdx, addError, addWarning);
  }

  // ===================================================================
  // 6. Cards
  // ===================================================================
  if (sCards) {
    game.cards = parseCardsSection(lines, sCards.bodyStartIdx, sCards.bodyEndIdx, addError, addWarning);
  }

  // ===================================================================
  // 7. Cross-checks
  // ===================================================================
  if (game.questions && game.questions.length !== 5) {
    addError(bodyStart, `Должно быть ровно 5 вопросов, найдено ${game.questions.length}`);
  }
  if (game.cards) {
    if (game.cards.length !== 25) {
      addError(bodyStart, `Должно быть ровно 25 карт, найдено ${game.cards.length}`);
    }
    // build extra array from (лишняя) markers
    game.extra = [];
    // validate: exactly one лишняя per round
    for (let round = 1; round <= 5; round++) {
      // oxlint-disable-next-line no-underscore-dangle
      const roundCards = game.cards.filter(c => c._round === round);
      // oxlint-disable-next-line no-underscore-dangle
      const extraInRound = roundCards.filter(c => c._extra);
      if (extraInRound.length !== 1) {
        addError(bodyStart, `Ход ${round}: должно быть ровно 1 лишняя карта, найдено ${extraInRound.length}`);
      }
      extraInRound.forEach(c => game.extra.push(c.value));
    }
    // clean up internal flags
    for (let ci = 0; ci < game.cards.length; ci++) {
      // oxlint-disable-next-line no-underscore-dangle
      delete game.cards[ci]._extra;
      // oxlint-disable-next-line no-underscore-dangle
      delete game.cards[ci]._round;
    }
  }

  if (errors.length > 0) {
    // still return game for partial data, but caller should check errors
  }

  return { game, errors, warnings };
}

// ===================================================================
// Questions parser
// ===================================================================
function parseQuestionsSection(lines, startIdx, endIdx, addError, addWarning) {
  const skipEmpty = (start) => {
    let i = start;
    while (i < lines.length && lines[i].trim() === '') i++;
    return i;
  };
  const questions = [];

  // find ### Q{N} blocks
  let i = startIdx;
  while (i <= endIdx) {
    // skip empty lines and round markers (### Ход {N})
    const trimmed = lines[i].trim();
    if (trimmed === '' || /^###\s+Ход/i.test(trimmed)) {
      i++;
      continue;
    }

    const qMatch = trimmed.match(/^###\s+Q(\d+)$/i);
    if (!qMatch) {
      i++;
      continue;
    }

    const qNum = parseInt(qMatch[1], 10);
    const qStart = i;

    // ---- question text (first non-empty after header) ----
    i++;
    i = skipEmpty(i);
    if (i > endIdx || lines[i].trim().startsWith('###')) {
      addError(qStart, `Вопрос Q${qNum}: не указан текст вопроса`);
      questions.push({ text: '', options: [], correct: [] });
      continue;
    }

    const text = lines[i].trim();
    if (text.length > 100) {
      addError(i, `Вопрос Q${qNum}: текст вопроса ${text.length} символов, макс. 100`);
    }
    i++;

    // ---- options ----
    const options = [];
    const correct = [];

    while (i <= endIdx) {
      const optTrimmed = lines[i].trim();
      if (optTrimmed === '') { i++; continue; }
      // skip HTML comments
      if (optTrimmed.startsWith('<!--')) {
        i++;
        continue;
      }
      if (optTrimmed.startsWith('###')) break; // next block or section

      const optMatch = optTrimmed.match(/^-\s+(?:верно:\s*)?(.+)/);
      if (!optMatch) {
        addWarning(i, `Вопрос Q${qNum}: не удалось распознать вариант ответа: "${optTrimmed}"`);
        i++;
        continue;
      }

      const isCorrect = optTrimmed.startsWith('- верно:');
      const optText = optMatch[1].trim();

      if (optText.length > 30) {
        addError(i, `Вопрос Q${qNum}: вариант ответа "${optText.slice(0, 20)}…" — ${optText.length} символов, макс. 30`);
      }

      options.push(optText);
      if (isCorrect) correct.push(options.length - 1);
      i++;
    }

    if (options.length !== 4) {
      addError(qStart, `Вопрос Q${qNum}: должно быть ровно 4 варианта ответа, найдено ${options.length}`);
    }
    if (correct.length === 0) {
      addError(qStart, `Вопрос Q${qNum}: не отмечен правильный ответ (нужен "- верно:")`);
    }

    questions.push({ text, options, correct });
  }

  return questions;
}

// ===================================================================
// Cards parser
// ===================================================================
function parseCardsSection(lines, startIdx, endIdx, addError, addWarning) {
  const cards = [];

  let roundNum = 0;
  let i = startIdx;

  while (i <= endIdx) {
    const trimmed = lines[i].trim();
    i++;
    if (trimmed === '') continue;

    // track round markers
    const roundMatch = trimmed.match(/^###\s+Ход\s+(\d+)$/i);
    if (roundMatch) {
      roundNum++;
      continue;
    }

    // card header: #### Карта {N} [(лишняя)]
    const cardMatch = trimmed.match(/^####\s+Карта\s+(\d+)(?:\s+\((\S+)\))?$/i);
    if (!cardMatch) {
      // skip HTML comments
      if (trimmed.startsWith('<!--')) continue;
      addWarning(i - 1, `Не удалось распознать: "${trimmed}"`);
      continue;
    }

    const cardNum = parseInt(cardMatch[1], 10);
    const suffix = cardMatch[2] ? cardMatch[2].toLowerCase() : '';
    const isExtra = suffix === 'лишняя';

    if (suffix && suffix !== 'лишняя') {
      addWarning(i - 1, `Карта ${cardNum}: неизвестный суффикс "(${cardMatch[2]})", ожидается "(лишняя)"`);
    }

    // expected position (1-based)
    const expectedNum = cards.length + 1;
    if (cardNum !== expectedNum) {
      addError(i - 1, `Карта ${cardNum}: ожидался номер ${expectedNum} (порядок нарушен)`);
    }

    // body: everything until next #### or ### or section ##
    // skip empty lines after header
    while (i <= endIdx && lines[i].trim() === '') i++;
    const bodyStart = i;

    let bodyEnd = i;
    while (bodyEnd <= endIdx) {
      const bt = lines[bodyEnd].trim();
      if (/^#{1,4}\s/.test(bt)) break;
      bodyEnd++;
    }
    bodyEnd--; // last content line
    if (bodyEnd < bodyStart) bodyEnd = bodyStart - 1;

    const bodyLines = [];
    for (let j = bodyStart; j <= bodyEnd; j++) {
      bodyLines.push(lines[j]);
    }
    const body = bodyLines.join('\n').trim();
    i = bodyEnd + 1; // resume after body

    // body — всё содержимое карты (жирный заголовок остаётся как часть Markdown)
    cards.push({
      // oxlint-disable-next-line no-underscore-dangle
      _extra: isExtra,
      // oxlint-disable-next-line no-underscore-dangle
      _round: roundNum,
      color: 'red', // default, not used yet
      value: cardNum,
      body,
    });
  }

  return cards;
}

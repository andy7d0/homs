/**
 * Parse game definition from markdown (GAME-SPEC.md format).
 * @param {string} md - raw markdown string
 * @returns {object} game object matching games-defaults PHP structure
 */
export function parseGameMd(md) {
  const game = {};

  // --- YAML frontmatter ---
  const fmMatch = md.match(/^---\s*\n([\s\S]*?)\n---/);
  if (fmMatch) {
    for (const line of fmMatch[1].split('\n')) {
      const kv = line.match(/^(\w+):\s*(.+)/);
      if (kv) {
        const k = kv[1], v = kv[2].trim();
        game[k] = k === 'difficulty' ? parseInt(v, 10) : v;
      }
    }
  }

  const body = fmMatch ? md.slice(fmMatch.index + fmMatch[0].length) : md;

  // --- Sections ---
  const sections = splitSections(body);
  for (const sec of sections) {
    const h = sec.heading.toLowerCase();
    if (h === 'description') {
      game.description = sec.body.trim();
    } else if (h === 'questions') {
      game.questions = parseQuestions(sec.body);
    } else if (h === 'cards') {
      game.cards = parseCards(sec.body);
    }
  }

  return game;
}

function splitSections(md) {
  const result = [];
  const re = /^##\s+(.+)$/gm;
  let lastIdx = 0, lastHeading = null;
  let match;
  while ((match = re.exec(md)) !== null) {
    if (lastHeading !== null) {
      result.push({ heading: lastHeading, body: md.slice(lastIdx, match.index) });
    }
    lastHeading = match[1].trim();
    lastIdx = match.index + match[0].length;
  }
  if (lastHeading !== null) {
    result.push({ heading: lastHeading, body: md.slice(lastIdx) });
  }
  return result;
}

function parseQuestions(body) {
  const questions = [];
  const blocks = body.split(/^###\s+/gm).filter(Boolean);
  for (const block of blocks) {
    const lines = block.split('\n');
    const header = lines[0].trim();

    // weight from heading: "Q1 (weight: 3)" or "Q1"
    let weight = 2;
    const wm = header.match(/weight:\s*(\d+)/);
    if (wm) weight = parseInt(wm[1], 10);

    // question text = next non-empty line after header
    let qi = 1;
    while (qi < lines.length && lines[qi].trim() === '') qi++;
    const text = lines[qi] ? lines[qi].trim() : '';
    qi++;

    // options
    const options = [];
    const correct = [];
    let optIdx = 0;
    while (qi < lines.length) {
      const line = lines[qi].trim();
      if (line === '' || line.startsWith('#')) break;
      const optMatch = line.match(/^-\s+(?:correct:\s*)?(.+)/);
      if (optMatch) {
        const isCorrect = line.startsWith('- correct:');
        options.push(optMatch[1].trim());
        if (isCorrect) correct.push(optIdx);
        optIdx++;
      }
      qi++;
    }

    questions.push({ text, options, correct, weight });
  }
  return questions;
}

function parseCards(body) {
  const cards = [];
  const blocks = body.split(/^###\s+/gm).filter(Boolean);
  for (const block of blocks) {
    const lines = block.split('\n');
    const header = lines[0].trim();
    // "Card 1 (red)" -> color
    const cm = header.match(/Card\s+\d+\s+\((\w+)\)/);
    const color = cm ? cm[1] : 'red';

    // body: everything after first non-empty line after header
    let bi = 1;
    while (bi < lines.length && lines[bi].trim() === '') bi++;
    const cardBody = lines.slice(bi).join('\n').trim();

    // extract title from **bold** first line
    let title = '';
    let rest = cardBody;
    const titleMatch = cardBody.match(/^\*\*(.+?)\*\*/);
    if (titleMatch) {
      title = titleMatch[1];
      rest = cardBody.slice(titleMatch.index + titleMatch[0].length).trim();
    }

    cards.push({
      color,
      value: cards.length + 1,
      body: rest,
    });
  }
  return cards;
}

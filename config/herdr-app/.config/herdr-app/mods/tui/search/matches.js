// What the search looks through: one terminal's history and screen as text,
// every place a query appears in it, and the cells of one match, as
// terminal.select takes them.
import { terminalRows } from "herdr";

// terminalRows reads at most this many rows at a time.
const ROWS_PER_READ = 128;
// An empty cell reads as "", so it counts as a space to keep text in line
// with the cells.
const EMPTY_CELL_TEXT = " ";

// Every row's text, oldest first, or null when the terminal has no view to
// read. It pauses after each chunk: the app interrupts a mod that runs too
// long at once, which a long history would.
export async function readRowTexts({ terminal, cx }) {
  const texts = [];
  for (let from = 0; ; from += ROWS_PER_READ) {
    const chunk = terminalRows(terminal, from, ROWS_PER_READ);
    if (!chunk) return from === 0 ? null : texts;

    for (const row of chunk.rows) texts.push(rowText(row));
    const isLastChunk = from + ROWS_PER_READ >= chunk.total;
    if (isLastChunk) return texts;

    await cx.sleep(0);
  }
}

// Where `query` appears, oldest first, as {row, start, length} in characters.
// Smart case: a query without capitals ignores case. A match does not run
// across a wrapped line.
export function findMatches(texts, query) {
  if (query === "") return [];

  const ignoresCase = query === query.toLowerCase();
  const matches = [];
  texts.forEach((rowText, row) => {
    const text = ignoresCase ? rowText.toLowerCase() : rowText;
    let start = text.indexOf(query);
    while (start !== -1) {
      matches.push({ row, start, length: query.length });
      start = text.indexOf(query, start + 1);
    }
  });
  return matches;
}

// The first and last cell a match covers: a wide character takes two
// columns, so its row is read again to place it.
export function matchCells({ terminal, match }) {
  const cells = terminalRows(terminal, match.row, 1)?.rows[0]?.cells ?? [];
  const lastChar = match.start + match.length - 1;
  let char = 0;
  let col = 0;
  let startCol = 0;
  let endCol = 0;

  for (const cell of cells) {
    const width = cell.wide ? 2 : 1;
    const charsInCell = (cell.text || EMPTY_CELL_TEXT).length;
    const cellLastChar = char + charsInCell - 1;
    if (char <= match.start && match.start <= cellLastChar) startCol = col;
    if (char <= lastChar && lastChar <= cellLastChar) endCol = col + width - 1;

    char += charsInCell;
    col += width;
  }
  return {
    at: { row: match.row, col: startCol },
    to: { row: match.row, col: endCol },
  };
}

function rowText(row) {
  let text = "";
  for (const cell of row.cells) text += cell.text || EMPTY_CELL_TEXT;
  return text;
}

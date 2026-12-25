export interface DiffLine {
  kind: "same" | "add" | "remove";
  text: string;
  oldLine?: number;
  newLine?: number;
}

function lcsMatrix(left: string[], right: string[]): number[][] {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const matrix: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));

  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      if (left[row - 1] === right[col - 1]) {
        matrix[row][col] = matrix[row - 1][col - 1] + 1;
      } else {
        matrix[row][col] = Math.max(matrix[row - 1][col], matrix[row][col - 1]);
      }
    }
  }

  return matrix;
}

export function diffLines(oldText: string, newText: string): DiffLine[] {
  const left = oldText.split("\n");
  const right = newText.split("\n");
  const matrix = lcsMatrix(left, right);
  const result: DiffLine[] = [];

  let row = left.length;
  let col = right.length;

  const stack: DiffLine[] = [];

  while (row > 0 || col > 0) {
    if (row > 0 && col > 0 && left[row - 1] === right[col - 1]) {
      stack.push({ kind: "same", text: left[row - 1], oldLine: row, newLine: col });
      row -= 1;
      col -= 1;
    } else if (col > 0 && (row === 0 || matrix[row][col - 1] >= matrix[row - 1][col])) {
      stack.push({ kind: "add", text: right[col - 1], newLine: col });
      col -= 1;
    } else if (row > 0) {
      stack.push({ kind: "remove", text: left[row - 1], oldLine: row });
      row -= 1;
    }
  }

  while (stack.length > 0) {
    result.push(stack.pop() as DiffLine);
  }

  return result;
}

/** The changed lines with a few unchanged ones around them, one group per place in the file. */
export function diffHunks(oldText: string, newText: string, context = 2): DiffLine[][] {
  const lines = diffLines(oldText, newText);
  const hunks: DiffLine[][] = [];
  let lastShown = -1;

  lines.forEach((line, index) => {
    if (line.kind === "same") {
      return;
    }
    const from = Math.max(lastShown + 1, index - context);
    if (lastShown === -1 || from > lastShown + 1) {
      hunks.push([]);
    }
    const to = Math.min(lines.length - 1, index + context);
    hunks[hunks.length - 1]!.push(...lines.slice(from, to + 1));
    lastShown = Math.max(lastShown, to);
  });

  return hunks;
}

export function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<>|#]/g, '\\$&');
}

export function markdownTable(headers: string[], rows: string[][]): string {
  const line = (cells: string[]) =>
    `| ${cells.map((cell) => escapeMarkdown(cell).replace(/\s*\n\s*/g, ' ')).join(' | ')} |`;
  return [line(headers), `| ${headers.map(() => '---').join(' | ')} |`, ...rows.map(line)].join(
    '\n',
  );
}

// The fence is longer than any run of backticks in the code, so the code cannot close it.
export function codeBlock(code: string, language: string): string {
  const longest = Math.max(0, ...Array.from(code.matchAll(/`+/g), (match) => match[0].length));
  const fence = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}${language}\n${code}\n${fence}`;
}

// Levels that skip steps are only nested one step deeper, so the outline stays a valid list.
export function withDepths<Item>(
  items: Item[],
  level: (item: Item) => number,
): { item: Item; depth: number }[] {
  const stack: number[] = [];
  return items.map((item) => {
    const current = level(item);
    for (let top = stack.at(-1); top !== undefined && top >= current; top = stack.at(-1)) {
      stack.pop();
    }
    stack.push(current);
    return { item, depth: stack.length - 1 };
  });
}

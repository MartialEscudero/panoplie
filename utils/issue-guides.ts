import type { Guide } from '@/components/IssueGuides';

// Keeps the guides of the issues found, in the order of the examples.
export function buildGuides<Id extends string>(
  examples: Record<Id, string>,
  found: Iterable<string>,
  text: (id: Id, part: 'title' | 'why' | 'fix') => string,
): Guide[] {
  const wanted = new Set(found);
  return (Object.keys(examples) as Id[])
    .filter((id) => wanted.has(id))
    .map((id) => ({
      id,
      title: text(id, 'title'),
      why: text(id, 'why'),
      fix: text(id, 'fix'),
      code: examples[id],
    }));
}

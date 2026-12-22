import { highlightJson } from '@/utils/json-highlight';
import './json-code.scss';

export function JsonCode({ text }: { text: string }) {
  return (
    <pre className="json-code">
      <code lang="en">
        {highlightJson(text).map((token, index) =>
          token.kind === 'plain' ? (
            token.text
          ) : (
            <span key={index} className={`json-code__token json-code__token--${token.kind}`}>
              {token.text}
            </span>
          ),
        )}
      </code>
    </pre>
  );
}

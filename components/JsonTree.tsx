import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { i18n } from '@/utils/i18n';
import { ownTypes } from '@/utils/json-types';
import { Icon } from './Icon';
import './json-tree.scss';

const openDepth = 3;

interface JsonNodeProps {
  name: string | null;
  value: unknown;
  depth: number;
}

function leafKind(value: unknown): string {
  if (typeof value === 'string') {
    return 'string';
  }
  return value === null ? 'null' : 'literal';
}

function NodeName({ name }: { name: string | null }) {
  return name === null ? null : (
    <>
      <span className="json-tree__key">{name}</span>
      <span className="json-tree__colon">:</span>
    </>
  );
}

function JsonNode({ name, value, depth }: JsonNodeProps) {
  const [open, setOpen] = useState(depth < openDepth);

  if (typeof value !== 'object' || value === null) {
    return (
      <li className="json-tree__item">
        <span className="json-tree__row">
          <span className="json-tree__spacer" />
          <NodeName name={name} />
          <span className={`json-tree__value json-tree__value--${leafKind(value)}`}>
            {JSON.stringify(value)}
          </span>
        </span>
      </li>
    );
  }

  const isArray = Array.isArray(value);
  const entries: [string, unknown][] = isArray
    ? value.map((item, index) => [String(index), item])
    : Object.entries(value);
  const types = ownTypes(value);

  return (
    <li className="json-tree__item">
      <button
        className="json-tree__row json-tree__row--toggle"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon icon={open ? ChevronDown : ChevronRight} small />
        <NodeName name={name} />
        {types.map((type) => (
          <span key={type} className="json-tree__type">
            {type}
          </span>
        ))}
        <span className="json-tree__count" aria-hidden="true">
          {isArray ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
        <span className="visually-hidden">
          {i18n.t(isArray ? 'jsonTree.items' : 'jsonTree.properties', [String(entries.length)])}
        </span>
      </button>
      {open && entries.length > 0 && (
        <ul className="json-tree__children">
          {entries.map(([key, item]) => (
            <JsonNode key={key} name={key} value={item} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function JsonTree({ value, label }: { value: unknown; label: string }) {
  return (
    <ul className="json-tree" aria-label={label}>
      <JsonNode name={null} value={value} depth={0} />
    </ul>
  );
}

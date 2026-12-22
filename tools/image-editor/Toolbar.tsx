import { Icon } from '@/components/Icon';
import { Tooltip } from '@/components/Tooltip';
import { i18n } from '@/utils/i18n';
import { editorTools, type EditorTool } from './tools';
import './toolbar.scss';

interface ToolbarProps {
  tool: EditorTool;
  onChange: (tool: EditorTool) => void;
}

// Radio buttons drawn as a toolbar: one tab stop, then the arrow keys, as native radios do.
export function Toolbar({ tool, onChange }: ToolbarProps) {
  return (
    <fieldset className="toolbar">
      <legend className="visually-hidden">{i18n.t('imageEditor.toolbar')}</legend>
      {editorTools.map(({ id, icon, key, first }) => {
        const label = i18n.t(`imageEditor.tools.${id}`);
        return (
          <Tooltip key={id} label={`${label} (${key})`}>
            <label
              className={[
                'toolbar__tool',
                id === tool && 'toolbar__tool--active',
                first && 'toolbar__tool--first',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <input
                className="visually-hidden"
                type="radio"
                name="editor-tool"
                checked={id === tool}
                onChange={() => onChange(id)}
              />
              <Icon icon={icon} />
              <span className="visually-hidden">{label}</span>
            </label>
          </Tooltip>
        );
      })}
    </fieldset>
  );
}

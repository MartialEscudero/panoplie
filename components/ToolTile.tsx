import { findTool, type ToolId } from '@/utils/tools';
import { Icon } from './Icon';
import './tool-tile.scss';

interface ToolTileProps {
  toolId: ToolId;
  size?: 'small' | 'medium' | 'large';
}

// The tool icon on a tile tinted by its group, echoing the tiles of the logo.
export function ToolTile({ toolId, size = 'small' }: ToolTileProps) {
  const tool = findTool(toolId);
  return (
    <span className={`tool-tile tool-tile--${tool.group} tool-tile--${size}`}>
      <Icon icon={tool.icon} small={size === 'small'} large={size === 'large'} />
    </span>
  );
}

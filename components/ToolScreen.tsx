import { RotateCw } from 'lucide-react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { i18n } from '@/utils/i18n';
import { ColorPickerTool } from '@/tools/color-picker/ColorPickerTool';
import { BrokenLinksTool } from '@/tools/broken-links/BrokenLinksTool';
import { ContrastTool } from '@/tools/contrast/ContrastTool';
import { ImageAltTool } from '@/tools/image-alt/ImageAltTool';
import { ImageEditorTool } from '@/tools/image-editor/ImageEditorTool';
import { LandmarksTool } from '@/tools/landmarks/LandmarksTool';
import { SiteFilesTool } from '@/tools/site-files/SiteFilesTool';
import { DataLayerTool } from '@/tools/data-layer/DataLayerTool';
import { FontsTool } from '@/tools/fonts/FontsTool';
import { FormFillerTool } from '@/tools/form-filler/FormFillerTool';
import { FormsTool } from '@/tools/forms/FormsTool';
import { HeadingMapTool } from '@/tools/heading-map/HeadingMapTool';
import { HttpHeadersTool } from '@/tools/http-headers/HttpHeadersTool';
import { MediaInfoTool } from '@/tools/media-info/MediaInfoTool';
import { PageEditorTool } from '@/tools/page-editor/PageEditorTool';
import { PageTogglesTool } from '@/tools/page-toggles/PageTogglesTool';
import { JsonLdTool } from '@/tools/json-ld/JsonLdTool';
import { PerformanceTool } from '@/tools/performance/PerformanceTool';
import { ReflowTool } from '@/tools/reflow/ReflowTool';
import { RulerTool } from '@/tools/ruler/RulerTool';
import { SeoTool } from '@/tools/seo/SeoTool';
import { SharePreviewTool } from '@/tools/share-preview/SharePreviewTool';
import { TextSpacingTool } from '@/tools/text-spacing/TextSpacingTool';
import { TabOrderTool } from '@/tools/tab-order/TabOrderTool';
import { TargetSizeTool } from '@/tools/target-size/TargetSizeTool';
import { VisionSimulatorTool } from '@/tools/vision-simulator/VisionSimulatorTool';
import type { Surface } from '@/utils/display-mode';
import { toolDocs } from '@/utils/doc-links';
import { onRemovedFromPage } from '@/utils/page-effects-event';
import type { ToolId } from '@/utils/tools';
import { useActionClicks } from '@/utils/use-action-clicks';
import { DocLinks } from './DocLinks';
import { HighlightColorButton } from './HighlightColorButton';
import { Icon } from './Icon';
import { PageEffectsBanner } from './PageEffectsBanner';
import { ScreenHeader } from './ScreenHeader';
import { ToolsMenu } from './ToolsMenu';
import { ToolTile } from './ToolTile';
import { Tooltip } from './Tooltip';
import './tool-screen.scss';

export interface ToolViewProps {
  surface: Surface;
  onRescan: () => void;
}

const highlightTools: ToolId[] = [
  'headingMap',
  'imageAlt',
  'landmarks',
  'contrast',
  'brokenLinks',
  'targetSize',
  'forms',
  'textSpacing',
  'reflow',
  'ruler',
];

// These tools act on the page without listing anything from it.
const toolsWithoutScan: ToolId[] = [
  'visionSimulator',
  'colorPicker',
  'pageToggles',
  'imageEditor',
  'mediaInfo',
  'ruler',
  'pageEditor',
];

const toolViews: Partial<Record<ToolId, ComponentType<ToolViewProps>>> = {
  seo: SeoTool,
  jsonLd: JsonLdTool,
  sharePreview: SharePreviewTool,
  brokenLinks: BrokenLinksTool,
  siteFiles: SiteFilesTool,
  httpHeaders: HttpHeadersTool,
  headingMap: HeadingMapTool,
  imageAlt: ImageAltTool,
  landmarks: LandmarksTool,
  contrast: ContrastTool,
  tabOrder: TabOrderTool,
  targetSize: TargetSizeTool,
  forms: FormsTool,
  textSpacing: TextSpacingTool,
  reflow: ReflowTool,
  visionSimulator: VisionSimulatorTool,
  colorPicker: ColorPickerTool,
  pageToggles: PageTogglesTool,
  formFiller: FormFillerTool,
  fonts: FontsTool,
  performance: PerformanceTool,
  dataLayer: DataLayerTool,
  imageEditor: ImageEditorTool,
  ruler: RulerTool,
  pageEditor: PageEditorTool,
  mediaInfo: MediaInfoTool,
};

interface ToolScreenProps {
  surface: Surface;
  windowId: number;
  displaySwitch: ReactNode;
  toolId: ToolId;
  favorites: ToolId[];
  focusOnMount: boolean;
  onBack: () => void;
  onOpenTool: (id: ToolId) => void;
}

export function ToolScreen({
  surface,
  windowId,
  displaySwitch,
  toolId,
  favorites,
  focusOnMount,
  onBack,
  onOpenTool,
}: ToolScreenProps) {
  const actionClicks = useActionClicks(windowId);
  const [rescans, setRescans] = useState(0);
  const ToolView = toolViews[toolId];
  const docIds = toolDocs[toolId];
  const hasHighlight = highlightTools.includes(toolId);
  const rescan = () => setRescans((count) => count + 1);

  // Effects removed from the badge in the page: the tool reads the page again.
  useEffect(() => onRemovedFromPage(() => setRescans((count) => count + 1)), []);

  return (
    <>
      <ScreenHeader
        title={i18n.t(`tools.${toolId}.name`)}
        focusOnMount={focusOnMount}
        onBack={onBack}
      >
        <ToolsMenu
          currentToolId={toolId}
          favorites={favorites}
          onOpenTool={onOpenTool}
          onOpenHome={onBack}
        />
        {displaySwitch}
      </ScreenHeader>
      <main className="tool-screen">
        <PageEffectsBanner currentToolId={toolId} onOpenTool={onOpenTool} onCleared={rescan} />
        <div className="tool-screen__intro">
          <ToolTile toolId={toolId} size="medium" />
          <p className="tool-screen__description">{i18n.t(`tools.${toolId}.description`)}</p>
          {!toolsWithoutScan.includes(toolId) && (
            <Tooltip label={i18n.t('scan.rescan')}>
              <button
                className="button button--icon"
                type="button"
                aria-label={i18n.t('scan.rescan')}
                data-tour="rescan"
                onClick={rescan}
              >
                <Icon icon={RotateCw} small />
              </button>
            </Tooltip>
          )}
        </div>
        {ToolView ? (
          // A new key remounts the tool: it scans the page again and its overlay removes itself.
          <ToolView key={`${actionClicks}-${rescans}`} surface={surface} onRescan={rescan} />
        ) : (
          <p className="tool-screen__soon">{i18n.t('tool.comingSoon')}</p>
        )}
        {(hasHighlight || docIds) && (
          <div className="tool-screen__more">
            {hasHighlight && <HighlightColorButton row />}
            {docIds && <DocLinks ids={docIds} />}
          </div>
        )}
      </main>
    </>
  );
}

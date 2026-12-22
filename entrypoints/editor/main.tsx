import { renderPage } from '@/components/render-page';
import { EditorPage } from '@/tools/image-editor/EditorPage';

renderPage(() => <EditorPage id={new URLSearchParams(location.search).get('id')} />);

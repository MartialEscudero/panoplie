import { EditorPage } from 'shotbrush-core/editor/EditorPage';
import { Logo } from '@/components/Icon';
import { Loader } from '@/components/Loader';
import { renderPage } from '@/components/render-page';

const id = new URLSearchParams(location.search).get('id');

renderPage(() => <EditorPage id={id} Logo={Logo} Loader={Loader} />);

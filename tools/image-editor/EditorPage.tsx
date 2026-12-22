import { useEffect, useState } from 'react';
import { ErrorText } from '@/components/ErrorText';
import { Logo } from '@/components/Icon';
import { Loader } from '@/components/Loader';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { ImageDrop } from './ImageDrop';
import { Editor } from './Editor';
import { openFile, readEditorInput, type EditedImage } from './load';
import './editor-page.scss';

type PageState =
  | { step: 'loading' }
  | { step: 'empty'; error: string | null }
  | { step: 'open'; image: EditedImage };

// Shared by the two runs of the effect in strict mode: the image can only be read once.
let firstRead: Promise<EditedImage | null> | null = null;

export function EditorPage({ id }: { id: string | null }) {
  const [state, setState] = useState<PageState>(
    id === null ? { step: 'empty', error: null } : { step: 'loading' },
  );

  useEffect(() => {
    if (id === null) {
      return;
    }
    let active = true;
    const show = (next: PageState) => {
      if (active) {
        setState(next);
      }
    };
    firstRead ??= readEditorInput(id);
    firstRead.then(
      (image) =>
        show(
          image === null
            ? { step: 'empty', error: i18n.t('imageEditor.gone') }
            : { step: 'open', image },
        ),
      (error: unknown) => show({ step: 'empty', error: errorMessage(error) }),
    );
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    document.title = `${i18n.t('imageEditor.title')} - ${i18n.t('extName')}`;
  }, []);

  function open(file: File): void {
    openFile(file, file.name).then(
      (image) => setState({ step: 'open', image }),
      (error: unknown) => setState({ step: 'empty', error: errorMessage(error) }),
    );
  }

  if (state.step === 'open') {
    return <Editor image={state.image} />;
  }
  return (
    <main className="editor-page">
      <h1 className="editor-page__title">
        <span className="editor-page__logo">
          <Logo />
        </span>
        {i18n.t('imageEditor.title')}
      </h1>
      {state.step === 'loading' ? (
        <p className="editor-page__loading" role="status">
          <Loader label={i18n.t('imageEditor.loading')} />
        </p>
      ) : (
        <>
          {state.error !== null && <ErrorText>{state.error}</ErrorText>}
          <ImageDrop large onFile={open} onError={(error) => setState({ step: 'empty', error })} />
        </>
      )}
    </main>
  );
}

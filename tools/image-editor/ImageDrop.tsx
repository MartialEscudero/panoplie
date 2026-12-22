import { ClipboardPaste, ImageUp } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { readPastedImage } from './paste-image';
import './image-drop.scss';

interface ImageDropProps {
  large?: boolean;
  onFile: (file: File) => void;
  onError: (message: string) => void;
}

function firstImage(data: DataTransfer | null): File | null {
  return [...(data?.files ?? [])].find((file) => file.type.startsWith('image/')) ?? null;
}

// An image can be dropped anywhere on the screen, pasted, or chosen with the button.
export function ImageDrop({ large = false, onFile, onError }: ImageDropProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const receive = useEffectEvent((event: Event, data: DataTransfer | null) => {
    const file = firstImage(data);
    if (file !== null) {
      event.preventDefault();
      onFile(file);
    }
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener('paste', (event) => receive(event, event.clipboardData), { signal });
    document.addEventListener(
      'dragover',
      (event) => {
        event.preventDefault();
        setOver(true);
      },
      { signal },
    );
    document.addEventListener(
      'dragleave',
      (event) => {
        if (event.relatedTarget === null) {
          setOver(false);
        }
      },
      { signal },
    );
    document.addEventListener(
      'drop',
      (event) => {
        // Without this, the browser would leave the page to show the dropped file.
        event.preventDefault();
        setOver(false);
        receive(event, event.dataTransfer);
      },
      { signal },
    );
    return () => controller.abort();
  }, []);

  return (
    <div
      className={['image-drop', large && 'image-drop--large', over && 'image-drop--over']
        .filter(Boolean)
        .join(' ')}
    >
      <p className={large ? 'image-drop__text image-drop__text--large' : 'image-drop__text'}>
        {i18n.t('imageEditor.drop.text')}
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Emptied so that choosing the same file again still counts as a change.
          event.target.value = '';
          if (file !== undefined) {
            onFile(file);
          }
        }}
      />
      <div className="image-drop__actions">
        <button className="button" type="button" onClick={() => inputRef.current?.click()}>
          <Icon icon={ImageUp} small />
          {i18n.t('imageEditor.drop.choose')}
        </button>
        <button
          className="button"
          type="button"
          onClick={() =>
            readPastedImage().then(onFile, (error: unknown) => onError(errorMessage(error)))
          }
        >
          <Icon icon={ClipboardPaste} small />
          {i18n.t('imageEditor.drop.paste')}
        </button>
      </div>
    </div>
  );
}

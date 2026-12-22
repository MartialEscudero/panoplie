import { useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { i18n } from '@/utils/i18n';
import { maxProfileNameLength, type CustomProfile } from '@/utils/profiles';
import { toggleFavorite, toolGroups, tools } from '@/utils/tools';
import { ScreenHeader } from './ScreenHeader';
import { ToolTile } from './ToolTile';
import './profile-form.scss';

interface ProfileFormProps {
  displaySwitch: ReactNode;
  profile: CustomProfile;
  isNew: boolean;
  onBack: () => void;
  onSave: (profile: CustomProfile) => void;
  onDelete: (profile: CustomProfile) => void;
}

export function ProfileForm({
  displaySwitch,
  profile,
  isNew,
  onBack,
  onSave,
  onDelete,
}: ProfileFormProps) {
  const [name, setName] = useState(profile.name);
  const [selected, setSelected] = useState(profile.favorites);
  const [submitted, setSubmitted] = useState(false);
  const [confirmsDelete, setConfirmsDelete] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const toolsRef = useRef<HTMLFieldSetElement>(null);
  const nameMissing = submitted && name.trim() === '';
  const toolsMissing = submitted && selected.length === 0;

  function submit(event: FormEvent): void {
    event.preventDefault();
    setSubmitted(true);
    if (name.trim() === '') {
      nameRef.current?.focus();
    } else if (selected.length === 0) {
      toolsRef.current?.querySelector('input')?.focus();
    } else {
      onSave({ ...profile, name: name.trim(), favorites: selected });
    }
  }

  // The second click of a double click must not confirm what was never read.
  function clickDelete(event: MouseEvent): void {
    if (!confirmsDelete) {
      setConfirmsDelete(true);
    } else if (event.detail < 2) {
      onDelete(profile);
    }
  }

  return (
    <>
      <ScreenHeader
        title={i18n.t(isNew ? 'profiles.createTitle' : 'profiles.editTitle')}
        focusOnMount
        onBack={onBack}
      >
        {displaySwitch}
      </ScreenHeader>
      <main>
        <form className="profile-form" noValidate onSubmit={submit}>
          <div className="profile-form__field">
            <label className="profile-form__label" htmlFor="profile-name">
              {i18n.t('profiles.name')}
            </label>
            <input
              ref={nameRef}
              id="profile-name"
              className={
                nameMissing
                  ? 'profile-form__input profile-form__input--invalid'
                  : 'profile-form__input'
              }
              type="text"
              autoComplete="off"
              required
              maxLength={maxProfileNameLength}
              value={name}
              aria-invalid={nameMissing}
              aria-describedby={nameMissing ? 'profile-name-error' : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            {nameMissing && (
              <p id="profile-name-error" className="profile-form__error">
                {i18n.t('profiles.nameMissing')}
              </p>
            )}
          </div>
          <fieldset
            ref={toolsRef}
            className="profile-form__tools"
            aria-describedby={toolsMissing ? 'profile-tools-error' : undefined}
          >
            <legend className="profile-form__label">{i18n.t('profiles.tools')}</legend>
            {toolsMissing && (
              <p id="profile-tools-error" className="profile-form__error">
                {i18n.t('profiles.toolsMissing')}
              </p>
            )}
            {toolGroups.map((group) => (
              <fieldset key={group} className="profile-form__group">
                <legend className="profile-form__legend">{i18n.t(`home.groups.${group}`)}</legend>
                {tools
                  .filter((tool) => tool.group === group)
                  .map(({ id }) => (
                    <label key={id} className="profile-form__tool" htmlFor={`profile-tool-${id}`}>
                      <input
                        id={`profile-tool-${id}`}
                        className="profile-form__checkbox"
                        type="checkbox"
                        checked={selected.includes(id)}
                        onChange={() => setSelected(toggleFavorite(selected, id))}
                      />
                      <ToolTile toolId={id} />
                      {i18n.t(`tools.${id}.short`)}
                    </label>
                  ))}
              </fieldset>
            ))}
          </fieldset>
          <button className="button button--primary" type="submit">
            {i18n.t('profiles.save')}
          </button>
          {!isNew && (
            <button
              className="button profile-form__delete"
              type="button"
              onBlur={() => setConfirmsDelete(false)}
              onClick={clickDelete}
            >
              <span aria-live="polite">
                {i18n.t(confirmsDelete ? 'profiles.confirmDelete' : 'profiles.delete')}
              </span>
            </button>
          )}
        </form>
      </main>
    </>
  );
}

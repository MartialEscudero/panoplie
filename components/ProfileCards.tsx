import { Check, Pencil, Plus } from 'lucide-react';
import { i18n } from '@/utils/i18n';
import {
  hasFavorites,
  isCustomProfile,
  profiles,
  type AnyProfile,
  type CustomProfile,
} from '@/utils/profiles';
import { findTool, type ToolId } from '@/utils/tools';
import { Icon } from './Icon';
import './profile-cards.scss';

const places = 6;
const emptyPlaces = Array.from({ length: places }, (_, place) => place);

export function profileName(profile: AnyProfile): string {
  return isCustomProfile(profile) ? profile.name : i18n.t(`welcome.profiles.${profile.id}`);
}

interface ProfileCardsProps {
  favorites: ToolId[];
  customProfiles?: CustomProfile[];
  ownLabel: string;
  onChoose: (profile: AnyProfile) => void;
  onChooseOwn: () => void;
  onEdit?: (profile: CustomProfile) => void;
}

export function ProfileCards({
  favorites,
  customProfiles = [],
  ownLabel,
  onChoose,
  onChooseOwn,
  onEdit,
}: ProfileCardsProps) {
  return (
    <ul className="profile-cards">
      {[...profiles, ...customProfiles].map((profile) => {
        const isCustom = isCustomProfile(profile);
        const { length } = profile.favorites;
        const shown = length > places ? places - 1 : length;
        return (
          <li key={profile.id} className="profile-cards__item">
            <button
              className={`profile-card profile-card--${isCustom ? 'custom' : profile.id}`}
              type="button"
              onClick={() => onChoose(profile)}
            >
              <span className="profile-card__tools">
                {profile.favorites.slice(0, shown).map((id) => (
                  <span key={id} className="profile-card__tool">
                    <Icon icon={findTool(id).icon} small />
                  </span>
                ))}
                {length > shown && (
                  <span className="profile-card__tool" aria-hidden="true">
                    +{length - shown}
                  </span>
                )}
              </span>
              <span className="profile-card__name">
                {profileName(profile)}
                {hasFavorites(profile, favorites) && (
                  <>
                    <Icon icon={Check} small />
                    <span className="visually-hidden">{i18n.t('welcome.complete')}</span>
                  </>
                )}
              </span>
              <span className="visually-hidden">
                {profile.favorites.map((id) => i18n.t(`tools.${id}.short`)).join(', ')}
              </span>
            </button>
            {isCustom && onEdit && (
              <button
                className="button button--small button--icon button--quiet profile-cards__edit"
                type="button"
                aria-label={i18n.t('profiles.edit', [profile.name])}
                onClick={() => onEdit(profile)}
              >
                <Icon icon={Pencil} small />
              </button>
            )}
          </li>
        );
      })}
      <li className="profile-cards__item">
        <button className="profile-card profile-card--own" type="button" onClick={onChooseOwn}>
          <span className="profile-card__tools">
            {emptyPlaces.map((place) => (
              <span key={place} className="profile-card__tool profile-card__tool--empty">
                {place === 0 && <Icon icon={Plus} small />}
              </span>
            ))}
          </span>
          <span className="profile-card__name">{ownLabel}</span>
        </button>
      </li>
    </ul>
  );
}

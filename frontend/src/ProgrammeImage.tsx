import {MediaImage} from './MediaImage';
import type {Sport} from './data';

export function ProgrammeImage({sport, className, decorative = false}: {sport: Sport; className?: string; decorative?: boolean}) {
  return <MediaImage className={className} url={sport.image_url} alt={decorative ? '' : `${sport.name} programme photograph`}
    loading="lazy" decoding="async"/>;
}

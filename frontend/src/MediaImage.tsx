import {useState, type ComponentProps} from 'react';
import {useQuery} from '@tanstack/react-query';
import {asset, get} from './api';
import type {Settings} from './data';

export function useMediaSettings() {
  return useQuery({queryKey: ['settings'], queryFn: () => get<Settings>('/settings')});
}

type MediaImageProps = Omit<ComponentProps<'img'>, 'src'> & {url?: string | null; useFallback?: boolean};

export function MediaImage({url, useFallback = true, alt, onError, ...props}: MediaImageProps) {
  const {data} = useMediaSettings();
  const [failed, setFailed] = useState<string>();
  const primary = asset(url ?? undefined);
  const fallback = useFallback ? asset(data?.fallback_image) : undefined;
  const src = primary && primary !== failed ? primary : fallback;

  if (!src) return null;

  return <img {...props} key={src} src={src} alt={alt} onError={event => {
    if (src === primary && fallback && fallback !== primary) {
      setFailed(primary);
    } else {
      event.currentTarget.style.visibility = 'hidden';
    }
    onError?.(event);
  }}/>;
}

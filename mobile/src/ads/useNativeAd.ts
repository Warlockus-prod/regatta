import { useCallback, useEffect, useRef, useState } from 'react';
import { VoxNativeAd, type VoxNativeAdFields } from '../../modules/vox-ads';
import { useI18n } from '../i18n/context';
import { statusFromFailure, type AdRequestState } from './AdSlot';
import { useAdResultReport } from './measure';
import { VOX_APP_PAGE_URL, type VoxPlacement } from './vox-placements';

/**
 * One native ad (VOX SDK 1.4.0+): loads the fields for `place`, releases them on unmount
 * or reload, and opens the SSP click URL. The app draws the fields as its own card inside
 * VoxNativeAdContainer, which counts the impression.
 */
export function useNativeAd(place: VoxPlacement): {
  ad: VoxNativeAdFields | null;
  state: AdRequestState;
  reload: () => void;
  open: () => void;
} {
  const { lang } = useI18n();
  const [ad, setAd] = useState<VoxNativeAdFields | null>(null);
  const [state, setState] = useState<AdRequestState>({ status: VoxNativeAd ? 'loading' : 'idle' });
  const [reloadKey, setReloadKey] = useState(0);
  const current = useRef<string | null>(null);

  useEffect(() => {
    if (!VoxNativeAd) return;
    let cancelled = false;
    const startedAt = Date.now();
    setAd(null);
    setState({ status: 'loading' });
    VoxNativeAd.load(place.placeId, VOX_APP_PAGE_URL, lang)
      .then((fields) => {
        if (cancelled) {
          VoxNativeAd?.release(fields.handle);
          return;
        }
        current.current = fields.handle;
        setAd(fields);
        setState({ status: 'loaded', ms: Date.now() - startedAt });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : String(error);
        setState({ status: statusFromFailure(message), ms: Date.now() - startedAt, detail: message });
      });
    return () => {
      cancelled = true;
      if (current.current) VoxNativeAd?.release(current.current);
      current.current = null;
    };
  }, [place.placeId, lang, reloadKey]);

  // Native ads exist only in VOX SDK 1 for iOS; on Android the place reports no_bridge.
  useAdResultReport(place, 'vox1', state, { bridge: VoxNativeAd !== null });

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  const open = useCallback(() => {
    if (ad) VoxNativeAd?.click(ad.handle);
  }, [ad]);
  return { ad, state, reload, open };
}

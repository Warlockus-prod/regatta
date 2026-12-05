import { useEffect, useRef } from 'react';
import { AnalyticsEvent, type AnalyticsProps } from '../analytics/events';
import { useAnalytics } from '../analytics/use-analytics';
import type { AdRequestState } from './AdSlot';
import type { AdSdk } from './sdk';
import type { VoxPlacement } from './vox-placements';

/**
 * Ad measurement in the app's own analytics (PostHog, event `ad_result`), next to Hybrid's
 * console: Hybrid counts what the SSP served and paid, this counts what the phone saw,
 * per place, format, SDK, platform (`app_platform`) and install source (`app_distribution`).
 * It carries no ad content, advertiser or click URL, and it follows the analytics switch in
 * Settings like every other event.
 */
export type AdResult = 'filled' | 'no_fill' | 'error' | 'no_bridge';

/** Request state -> reported result; null while nothing is decided (idle, loading). */
export function adResultFor(state: AdRequestState | null): AdResult | null {
  if (state === null) return 'no_bridge';
  if (state.status === 'loaded') return 'filled';
  if (state.status === 'noFill') return 'no_fill';
  if (state.status === 'error') return 'error';
  return null;
}

/** A short failure label: no addresses (they can hold the whole request), at most 60 characters. */
export function adErrorLabel(detail: string | undefined): string | undefined {
  if (!detail) return undefined;
  const label = detail.replace(/[a-z][a-z0-9+.-]*:\/\/\S+/gi, 'url').replace(/\s+/g, ' ').trim().slice(0, 60);
  return label || undefined;
}

/** The `ad_result` properties, or null when the state is not an answer yet. */
export function adResultProps(
  placement: VoxPlacement,
  sdk: AdSdk,
  state: AdRequestState | null,
  house?: boolean,
): AnalyticsProps | null {
  const result = adResultFor(state);
  if (!result) return null;
  return {
    ad_place: placement.key,
    ad_format: placement.kind,
    ad_sdk: sdk,
    ad_result: result,
    ad_ms: state?.ms,
    ad_error: result === 'error' ? adErrorLabel(state?.detail) : undefined,
    ad_house: house,
  };
}

const NO_BRIDGE = { status: 'idle' } as const;

/**
 * Sends `ad_result` once for every answered request. A new request is a new state object,
 * so a reload or the next full-screen attempt counts again, a re-render does not. Without
 * the SDK's native module (`bridge` false) the place is reported once as `no_bridge`.
 * `house`: our own ad stands in for the empty place (showcase screens).
 */
export function useAdResultReport(
  placement: VoxPlacement,
  sdk: AdSdk,
  state: AdRequestState,
  options: { bridge?: boolean; house?: boolean } = {},
): void {
  const { capture } = useAnalytics();
  const bridge = options.bridge ?? true;
  const house = options.house;
  const reported = useRef<object | null>(null);
  useEffect(() => {
    const answer = bridge ? state : NO_BRIDGE;
    if (reported.current === answer) return;
    const props = adResultProps(placement, sdk, bridge ? state : null, house);
    if (!props) return;
    reported.current = answer;
    capture(AnalyticsEvent.AdResult, props);
  }, [bridge, capture, house, placement, sdk, state]);
}

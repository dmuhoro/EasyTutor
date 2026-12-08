import { lazy, Suspense } from 'react';
import { RouteFallback } from '../../components/RouteFallback';

const Screen = lazy(() =>
  import('../../screens/swe/SweDrillScreen').then((m) => ({ default: m.SweDrillScreen })),
);

/** Lazy route: the SWE drill and its pack never enter the entry chunk. */
export default function SweDrillRoute() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Screen />
    </Suspense>
  );
}

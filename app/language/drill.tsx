import { lazy, Suspense } from 'react';
import { RouteFallback } from '../../components/RouteFallback';

const Screen = lazy(() =>
  import('../../screens/language/LanguageDrillScreen').then((m) => ({ default: m.LanguageDrillScreen })),
);

/** Lazy route: the German drill and its pack never enter the entry chunk. */
export default function LanguageDrillRoute() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Screen />
    </Suspense>
  );
}

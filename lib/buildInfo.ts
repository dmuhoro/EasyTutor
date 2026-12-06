import { BUILD_INFO } from '../constants/buildInfo';

export interface BuildStamp {
  version: string;
  sha: string;
  builtAt: string;
}

/** Raw stamp data. Rendering goes through `t('buildStamp', …)` so the
 *  sentence stays localizable; this module never invents a value. */
export function getBuildStamp(): BuildStamp {
  return {
    version: BUILD_INFO.version || 'dev',
    sha: BUILD_INFO.sha || 'local',
    builtAt: BUILD_INFO.builtAt || 'unknown',
  };
}

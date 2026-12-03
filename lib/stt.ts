/**
 * Speech-to-text is not integrated in this build. Returning a scripted
 * transcript would send invented learner input to the tutor, so the capture
 * boundary fails closed with `null` and the caller shows an explicit message.
 */
export const startListening = async (): Promise<string | null> => {
  console.warn('[VOICE] Speech recognition is not available in this build');
  return null;
};

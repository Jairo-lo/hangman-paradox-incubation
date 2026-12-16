export type Cinematic =
  | 'intro'
  | 'start'
  | 'credits'
  | 'outro'
  | 'gameover-police'
  | 'gameover-fracture';

const bundled = import.meta.glob<string>('../../media/cinematics/*.mp4', {
  eager: true,
  import: 'default',
  query: '?url',
});

export function cinematicSource(cinematic: Cinematic, language: 'en' | 'es'): string | undefined {
  const file = cinematic + '.mp4';
  if (language === 'en') {
    const translated = bundled['../../media/cinematics/' + cinematic + '-en.mp4'];
    if (translated) return translated;
  }
  return bundled['../../media/cinematics/' + file];
}

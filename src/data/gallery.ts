type GalleryItemBase = {
  title: string;
  description: string;
  href: string;
};

export type GalleryDetail = GalleryItemBase & {
  type: 'detail';
  id: string;
  embedUrl?: string;
  embedTitle?: string;
};

type GalleryItem = GalleryDetail | (GalleryItemBase & { type: 'external' });

const gallery: GalleryItem[] = [
  {
    type: 'detail',
    id: 'nanimachi',
    title: 'NANIMACHI',
    description: 'Qiita Hackathon 2024 の発表資料',
    href: 'https://speakerdeck.com/naokiito/nanimachi',
    embedUrl: 'https://speakerdeck.com/player/38ae0f7a00774ce38228446dba174e37',
    embedTitle: 'NANIMACHIのスライド',
  },
];

export default gallery;

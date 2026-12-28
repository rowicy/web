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
    type: 'external',
    title: 'CHARIMACHI',
    description:
      '2025年度の「都知事杯 Open Data Hackathon」で開発した、警視庁などが公開しているオープンデータを活用して自転車利用者が安心して車道を走行できるよう支援するスマホ用ナビゲーションアプリ',
    href: 'https://odhackathon.metro.tokyo.lg.jp/collection/56/?year=2025',
  },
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

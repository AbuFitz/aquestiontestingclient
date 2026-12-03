// Captured with TinyFish from the public profile https://www.tiktok.com/@jackgunn3r on 2026-12-03.
// Jack Gunner is a co-founder and barber at REPHAIR. This is HIS account, shown as "Jack on TikTok" and kept out of the
// studio's own icon row. Covers are stored locally (no TikTok embed, no third-party request); each tile links to the post.
// Video captions could not be read (TikTok served an error page to the captured post URLs), so the alt text below is a
// plain description of what the cover frame shows, written by us.
export const tiktok = {
  handle: '@jackgunn3r',
  displayName: 'Jack Gunner',
  profileUrl: 'https://www.tiktok.com/@jackgunn3r',
  bio: 'Barber · Co-Founder @rephair_ · Hemel Hempstead',
  followers: '3,550',
  likes: '80.8K',
  capturedOn: '3 Dec 2026',
} as const;

export type TikTokTile = { id: string; file: string; alt: string; views: string; kind: 'video' | 'photo' };

// Ordered for the page. Left out on purpose: frames that are not about the studio (a parcel, a holiday clip, a text card).
export const tiktokTiles: TikTokTile[] = [
  { id: '7704344160710528288', file: 'building.jpg', alt: 'The Marlowes 77 building from the street, white with dark lettering', views: '5.8K', kind: 'video' },
  { id: '7706226322057481505', file: 'studio.jpg', alt: 'The studio: a barber chair, a mirror and a wooden counter in a white room', views: '1.1K', kind: 'video' },
  { id: '7708829355388046614', file: 'haircut.jpg', alt: 'A fresh haircut seen from the side, client in a REPHAIR cape', views: '1.0K', kind: 'video' },
  { id: '7681677547884514582', file: 'fade.jpg', alt: 'A skin fade with a tied-up top knot, side view', views: '1.1K', kind: 'video' },
  { id: '7686874427690208544', file: 'scissors.jpg', alt: 'Scissor work close up, hair sectioned with clips', views: '857', kind: 'video' },
  { id: '7702474525845343520', file: 'studio-wall.jpg', alt: 'Pointing along the studio wall at the mirror and workstation', views: '1.0K', kind: 'video' },
  { id: '7701725353961606432', file: 'driveway.jpg', alt: 'The driveway at the back of the building with traffic cones and the stairs behind', views: '1.8K', kind: 'video' },
  { id: '7703217137850010912', file: 'fitout.jpg', alt: 'Jack in the studio during the fit-out, pulling off wall covering', views: '1.9K', kind: 'video' },
  { id: '7705759346940038433', file: 'jack.jpg', alt: 'Jack Gunner talking to the camera', views: '1.3K', kind: 'video' },
];

export const tiktokUrl = (t: TikTokTile) => `https://www.tiktok.com/@jackgunn3r/${t.kind === 'photo' ? 'photo' : 'video'}/${t.id}`;

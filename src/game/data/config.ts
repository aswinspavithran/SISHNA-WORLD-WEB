// SISHNA WORLD — central configuration
// All personal text Aswin may want to edit lives in this file.

export const GAME = {
  name: 'SISHNA WORLD',
  tagline: 'A World of Endless Little Adventures.',
  creator: 'Aswin',
  dedicatedTo: 'Sishna',
  credit: 'Created with care by Aswin.',
  version: '1.0.0',
  // Playable worlds use the Blender HD model for Sishna (login/wardrobe previews
  // stay parametric so the character creator keeps working).
  sishnaHD: true
};

// Editable birthday celebration message (shown after collecting 7 birthday stars)
export const BIRTHDAY_MESSAGE = {
  title: 'HAPPY BIRTHDAY, SISHNA!',
  body: `This little universe was created especially for you by Aswin.

Explore, play, laugh, discover and enjoy every corner of this world.

May your days be filled with happiness, unexpected adventures and beautiful memories.

Have an amazing birthday!`
};

// Editable personal message (Phase 7 of Aswin's Special Surprise)
export const ASWIN_MESSAGE = `Hey Sishna!

Happy Birthday once again!

I wanted to create something different for your birthday instead of just sending an ordinary birthday message.

So I made this little world for you.

I hope you enjoy exploring it, playing the games and discovering all its surprises.

Keep smiling, stay happy and never stop enjoying the little things in life.

Wishing you lots of happiness, success and wonderful memories ahead.

Have an amazing year!

— Aswin`;

// Firebase (cloud backup — optional, game works fully offline)
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBiQDHJL16dSSyPQurlZ2PWvKGolam2DH8',
  authDomain: 'sishna-world.firebaseapp.com',
  projectId: 'sishna-world',
  storageBucket: 'sishna-world.firebasestorage.app',
  messagingSenderId: '583659510398',
  appId: '1:583659510398:web:2a3e64e9117b21a388162f'
};

export const STORAGE_KEYS = {
  save: 'sishna_world_save_v1',
  settings: 'sishna_world_settings_v1',
  introSeen: 'sishna_world_intro_seen_v1'
};

export const ASSET_BASE = '/assets';

const ARMORY_ITEMS = [
  // Frames
  { id: 'frame_default', name: 'Recruit Ring', slot: 'frame', rarity: 'common', icon: '⭕', description: 'Standard dark steel avatar border.', requirementText: 'Unlocked by default' },
  { id: 'frame_cyan_pulse', name: 'Cyber Pulse Frame', slot: 'frame', rarity: 'rare', icon: '💠', description: 'Glowing cyan tactical avatar ring.', requirementText: 'Reach Season Level 2 or Level 3' },
  { id: 'frame_neon_violet', name: 'Neon Violet Frame', slot: 'frame', rarity: 'epic', icon: '🟣', description: 'Animated neon purple aura border.', requirementText: 'Unlock Coding Node 3 or Reach Level 5' },
  { id: 'frame_solar_gold', name: 'Solar Sovereign Frame', slot: 'frame', rarity: 'legendary', icon: '✨', description: 'Gilded legendary commander border.', requirementText: 'Reach Season Level 15 or Defeat 5 Bosses' },
  { id: 'frame_mythic_prism', name: 'Mythic Prism Frame', slot: 'frame', rarity: 'mythic', icon: '🌈', description: 'Prismatic mythic aura for elite grinders.', requirementText: 'Unlock Legend Rank or Level 20' },

  // Backgrounds
  { id: 'bg_obsidian', name: 'Obsidian Void', slot: 'background', rarity: 'common', icon: '🌑', description: 'Deep obsidian player card backdrop.', requirementText: 'Unlocked by default' },
  { id: 'bg_cyber_grid', name: 'Cyber Grid', slot: 'background', rarity: 'rare', icon: '🌐', description: 'Neon matrix horizon backdrop.', requirementText: 'Complete 10 missions or Season Level 4' },
  { id: 'bg_nebula_surge', name: 'Nebula Surge', slot: 'background', rarity: 'epic', icon: '🌌', description: 'Cosmic violet plasma backdrop.', requirementText: 'Unlock Fitness Node 3 or Season Level 8' },
  { id: 'bg_dragon_vault', name: 'Dragon Vault', slot: 'background', rarity: 'legendary', icon: '🐉', description: 'Prestigious obsidian & gold command card.', requirementText: 'Win a 1v1 Battle or Reach Level 12' },

  // Accessories
  { id: 'acc_none', name: 'No Accessory', slot: 'accessory', rarity: 'common', icon: '➖', description: 'Clean avatar appearance.', requirementText: 'Unlocked by default' },
  { id: 'acc_visor', name: 'Tactical Visor', slot: 'accessory', rarity: 'rare', icon: '🕶️', description: 'Cybernetic HUD badge next to avatar.', requirementText: 'Reach Season Level 3 or Focus Master' },
  { id: 'acc_spark', name: 'Plasma Aura', slot: 'accessory', rarity: 'epic', icon: '⚡', description: 'Electric plasma crest on your profile.', requirementText: 'Defeat your first Daily Boss' },
  { id: 'acc_crown', name: 'Arena Crown', slot: 'accessory', rarity: 'legendary', icon: '👑', description: 'Royal crown emblem for champions.', requirementText: 'Reach Season Level 20 or Legend Rank' },

  // Titles
  { id: 'title_beginner', name: 'Beginner', slot: 'title', rarity: 'common', icon: '🏷️', description: 'Ready to enter the arena.', requirementText: 'Unlocked by default' },
  { id: 'title_task_hunter', name: 'Task Hunter', slot: 'title', rarity: 'rare', icon: '🎯', description: 'Relentless mission finisher.', requirementText: 'Complete 25 missions or Season Level 5' },
  { id: 'title_coding_warrior', name: 'Coding Warrior', slot: 'title', rarity: 'epic', icon: '💻', description: 'Master of the Coding skill tree.', requirementText: 'Reach Coding Skill Level 3' },
  { id: 'title_focus_master', name: 'Focus Master', slot: 'title', rarity: 'epic', icon: '🧠', description: 'Unbreakable concentration.', requirementText: 'Complete 10 Focus sessions' },
  { id: 'title_consistency_king', name: 'Consistency King', slot: 'title', rarity: 'legendary', icon: '🔥', description: 'Never misses a day.', requirementText: 'Maintain a 14-day streak' },
  { id: 'title_productivity_beast', name: 'Productivity Beast', slot: 'title', rarity: 'legendary', icon: '🐉', description: 'Crushes high-difficulty objectives.', requirementText: 'Complete 100 missions' },
  { id: 'title_season_champion', name: 'Season Champion', slot: 'title', rarity: 'mythic', icon: '🏆', description: 'Conquered a 30-day Productivity Season.', requirementText: 'Reach Season Level 20' },
  { id: 'title_legendary_player', name: 'Legendary Player', slot: 'title', rarity: 'mythic', icon: '👑', description: 'Apex competitor of LEVELUP.', requirementText: 'Reach Legend Rank or Level 25' },

  // Themes
  { id: 'theme_neon_purple', name: 'Neon Void (Default)', slot: 'theme', rarity: 'common', icon: '🎨', description: 'Signature LEVELUP purple neon palette.', requirementText: 'Unlocked by default' },
  { id: 'theme_cyber_cyan', name: 'Cyber Cyan', slot: 'theme', rarity: 'epic', icon: '🌊', description: 'Electric cyan command accents.', requirementText: 'Reach Season Level 10' },
  { id: 'theme_crimson_apex', name: 'Crimson Apex', slot: 'theme', rarity: 'legendary', icon: '🩸', description: 'High-contrast crimson arena accents.', requirementText: 'Win 3 1v1 Battles or Reach Level 15' },
];

const ARMORY_MAP = new Map(ARMORY_ITEMS.map((item) => [item.id, item]));

module.exports = {
  ARMORY_ITEMS,
  ARMORY_MAP,
};

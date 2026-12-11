const User = require('../models/User');
const { ARMORY_ITEMS, ARMORY_MAP } = require('../utils/armoryCatalog');
const { formatUserPayload } = require('../utils/awardXP');

// @desc    Get Armory catalog with unlock status and currently equipped items
// @route   GET /api/armory
// @access  Private
const getArmory = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const unlockedSet = new Set(
      user.armory?.unlockedItems || ['frame_default', 'bg_obsidian', 'acc_none', 'title_beginner', 'theme_neon_purple']
    );

    // Auto-unlock level/milestone cosmetics if earned
    const autoUnlocked = [];
    if ((user.currentLevel || 1) >= 3) autoUnlocked.push('frame_cyan_pulse');
    if ((user.currentLevel || 1) >= 5) autoUnlocked.push('frame_neon_violet');
    if ((user.currentLevel || 1) >= 12) autoUnlocked.push('bg_dragon_vault');
    if ((user.currentLevel || 1) >= 15) autoUnlocked.push('theme_crimson_apex');
    if ((user.currentLevel || 1) >= 20 || user.rank === 'Legend') autoUnlocked.push('frame_mythic_prism', 'acc_crown', 'title_legendary_player');
    if ((user.tasksCompletedCount || 0) >= 10) autoUnlocked.push('bg_cyber_grid');
    if ((user.tasksCompletedCount || 0) >= 25) autoUnlocked.push('title_task_hunter');
    if ((user.tasksCompletedCount || 0) >= 100) autoUnlocked.push('title_productivity_beast');
    if ((user.longestStreak || 0) >= 14) autoUnlocked.push('title_consistency_king');

    const newOnes = autoUnlocked.filter((id) => !unlockedSet.has(id));
    if (newOnes.length > 0) {
      newOnes.forEach((id) => unlockedSet.add(id));
      await User.findByIdAndUpdate(req.user.id, {
        $addToSet: { 'armory.unlockedItems': { $each: newOnes } },
      });
    }

    const equipped = {
      frame: user.armory?.equippedFrame || 'frame_default',
      background: user.armory?.equippedBackground || 'bg_obsidian',
      accessory: user.armory?.equippedAccessory || 'acc_none',
      title: user.armory?.equippedTitle || 'title_beginner',
      theme: user.armory?.equippedTheme || 'theme_neon_purple',
    };

    const items = ARMORY_ITEMS.map((item) => ({
      ...item,
      unlocked: unlockedSet.has(item.id),
      equipped: equipped[item.slot] === item.id,
    }));

    res.json({
      success: true,
      items,
      equipped,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Equip or unequip an unlocked cosmetic item
// @route   PUT /api/armory/equip
// @access  Private
const equipItem = async (req, res) => {
  try {
    const { itemId, unequip = false } = req.body;
    const item = ARMORY_MAP.get(itemId);
    if (!item) {
      return res.status(404).json({ message: 'Armory item not found' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const unlockedSet = new Set(user.armory?.unlockedItems || []);
    if (!unequip && !unlockedSet.has(itemId)) {
      return res.status(403).json({ message: `Item locked. Requirement: ${item.requirementText}` });
    }

    const defaults = {
      frame: 'frame_default',
      background: 'bg_obsidian',
      accessory: 'acc_none',
      title: 'title_beginner',
      theme: 'theme_neon_purple',
    };

    const slotFieldMap = {
      frame: 'equippedFrame',
      background: 'equippedBackground',
      accessory: 'equippedAccessory',
      title: 'equippedTitle',
      theme: 'equippedTheme',
    };

    if (!user.armory) {
      user.armory = {
        equippedFrame: 'frame_default',
        equippedBackground: 'bg_obsidian',
        equippedAccessory: 'acc_none',
        equippedTitle: 'title_beginner',
        equippedTheme: 'theme_neon_purple',
        unlockedItems: Array.from(unlockedSet),
      };
    }

    const field = slotFieldMap[item.slot];
    user.armory[field] = unequip ? defaults[item.slot] : itemId;
    await user.save();

    res.json({
      success: true,
      message: unequip ? `Unequipped ${item.name}` : `Equipped ${item.name}!`,
      armory: user.armory,
      user: formatUserPayload(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getArmory,
  equipItem,
};

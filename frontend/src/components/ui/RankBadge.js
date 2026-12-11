import React from 'react';

const RANK_META = {
  Bronze: { icon: '🛡️', color: '#CD7F32', bg: 'from-amber-700/20 to-amber-900/10', border: 'border-amber-600/40' },
  Silver: { icon: '⚔️', color: '#CBD5E1', bg: 'from-slate-300/20 to-slate-500/10', border: 'border-slate-300/40' },
  Gold: { icon: '🏅', color: '#FACC15', bg: 'from-yellow-400/20 to-amber-500/10', border: 'border-yellow-400/40' },
  Platinum: { icon: '💠', color: '#22D3EE', bg: 'from-cyan-400/20 to-teal-500/10', border: 'border-cyan-400/40' },
  Diamond: { icon: '💎', color: '#38BDF8', bg: 'from-sky-400/20 to-blue-500/10', border: 'border-sky-400/40' },
  Master: { icon: '🔮', color: '#A855F7', bg: 'from-purple-500/20 to-violet-600/10', border: 'border-purple-400/40' },
  Grandmaster: { icon: '🔥', color: '#F43F5E', bg: 'from-rose-500/20 to-red-600/10', border: 'border-rose-400/40' },
  Legend: { icon: '👑', color: '#F59E0B', bg: 'from-amber-400/25 to-orange-500/15', border: 'border-amber-400/50' },
};

const RankBadge = ({ rank = 'Bronze', size = 'md', showLabel = true, className = '' }) => {
  const meta = RANK_META[rank] || RANK_META.Bronze;
  const sizes = {
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-xs gap-1.5',
    lg: 'px-3.5 py-1.5 text-sm gap-2',
  };

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full bg-gradient-to-r border ${meta.bg} ${meta.border} ${sizes[size]} ${className}`}
      style={{ color: meta.color }}
    >
      <span>{meta.icon}</span>
      {showLabel && <span>{rank}</span>}
    </span>
  );
};

export { RANK_META };
export default RankBadge;

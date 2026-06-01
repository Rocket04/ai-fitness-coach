import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { useAppStore } from '../../store/index.js';
import { getAchievementStatus, groupByCategory } from '../../domains/achievements/achievements.js';
import './AchievementsPage.css';

const TIER_ORDER = ['bronze', 'silver', 'gold'];
const CATEGORY_ORDER = ['checkin', 'workout', 'streak', 'recovery', 'test', 'consistency'];

export default function AchievementsPage({ onBack }) {
  const { t } = useTranslation();
  const { sessions, checkins, trainDays, startDate } = useAppStore();

  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await getAchievementStatus(sessions, checkins, trainDays, startDate);
      if (!cancelled) {
        setAchievements(result);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [sessions, checkins, trainDays, startDate]);

  const unlocked = achievements.filter(a => a.earnedAt);
  const total = achievements.length;

  const byCategory = groupByCategory(achievements);
  const unlockedByCategory = groupByCategory(unlocked.map(a => ({ ...a, earnedAt: a.earnedAt })));

  const filteredCategories = activeCategory === 'all'
    ? Object.entries(byCategory)
    : [[activeCategory, byCategory[activeCategory] || []]];

  return (
    <div className="achievements-page">
      <div className="achievements-header">
        <button className="achievements-back" onClick={onBack}>
          <ArrowLeft size={20} />
          <span>{t('achievements.back')}</span>
        </button>
        <h2>{t('achievements.title')}</h2>
      </div>

      <div className="achievements-summary">
        <span className="achievements-count">{unlocked.length}</span>
        <span className="achievements-label">/ {total} {t('achievements.unlocked')}</span>
        <div className="achievements-bar">
          <div
            className="achievements-bar__fill"
            style={{ width: total > 0 ? `${(unlocked.length / total) * 100}%` : '0%' }}
          />
        </div>
      </div>

      <div className="achievements-tabs">
        <button
          className={`achievements-tab${activeCategory === 'all' ? ' active' : ''}`}
          onClick={() => setActiveCategory('all')}
        >
          {t('achievements.all')}
        </button>
        {CATEGORY_ORDER.map(cat => (
          <button
            key={cat}
            className={`achievements-tab${activeCategory === cat ? ' active' : ''}`}
            onClick={() => setActiveCategory(cat)}
          >
            {t(`achievements.category.${cat}`)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading">{t('achievements.loading')}</div>
      ) : total === 0 ? (
        <div className="achievements-empty">{t('achievements.empty')}</div>
      ) : filteredCategories.length === 0 ? (
        <div className="achievements-empty">{t('achievements.empty')}</div>
      ) : (
        filteredCategories.map(([category, items]) => (
          TIER_ORDER.map(tier => {
            const tierItems = items.filter(a => a.tier === tier);
            if (tierItems.length === 0) return null;
            const unlockedInTier = (unlockedByCategory[category] || []).filter(a => a.tier === tier).length;
            return (
              <div key={`${category}-${tier}`} className="achievements-tier">
                <div className={`achievements-tier__title achievements-tier__title--${tier}`}>
                  <span className={`achievements-tier__icon--${tier}`}>
                    {tier === 'bronze' ? '🥉' : tier === 'silver' ? '🥈' : '🥇'}
                  </span>
                  <span>{t(`achievements.tier.${tier}`)}</span>
                  <span className="achievements-label">{unlockedInTier}/{tierItems.length}</span>
                </div>
                <div className="achievements-grid">
                  {tierItems.map(a => (
                    <div
                      key={a.key}
                      className={`achievements-card${a.earnedAt ? ' unlocked' : ' locked'}`}
                    >
                      <div className="achievements-card__icon">{a.icon}</div>
                      <div className="achievements-card__content">
                        <div className="achievements-card__name">{a.name}</div>
                        <div className="achievements-card__desc">{a.description}</div>
                        {a.earnedAt && (
                          <div className="status-unlocked">
                            {t('achievements.earnedAt')} {new Date(a.earnedAt).toLocaleDateString()}
                          </div>
                        )}
                        {!a.earnedAt && a.progress && (
                          <>
                            <div className="status-locked">
                              {a.progress.current}/{a.progress.target}
                            </div>
                            <div className="achievements-progress-bar">
                              <div
                                className="achievements-progress-bar__fill"
                                style={{
                                  width: a.progress.target > 0
                                    ? `${Math.min(100, (a.progress.current / a.progress.target) * 100)}%`
                                    : '0%',
                                }}
                              />
                            </div>
                          </>
                        )}
                        {!a.earnedAt && !a.progress && (
                          <div className="status-locked">{t('achievements.locked')}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        ))
      )}
    </div>
  );
}

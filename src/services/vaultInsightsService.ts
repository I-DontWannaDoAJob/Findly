import { Belonging, Memory } from '../types';

export interface VaultInsights {
  topLocations: { location: string; count: number }[];
  topCategory: { category: string; count: number } | null;
  topMood: { mood: string; count: number } | null;
  spokenBriefing: string;
}

/**
 * Computes real pattern insights from stored belongings & memories — unlocked free for every user.
 */
export function computeVaultInsights(
  belongings: Belonging[],
  memories: Memory[]
): VaultInsights {
  const locCounts = new Map<string, number>();
  const catCounts = new Map<string, number>();

  for (const item of belongings) {
    const loc = item.lastKnownLocation?.trim();
    if (loc) {
      locCounts.set(loc, (locCounts.get(loc) || 0) + 1);
    }
    const cat = item.category?.trim();
    if (cat) {
      catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
    }
  }

  const topLocations = Array.from(locCounts.entries())
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const sortedCategories = Array.from(catCounts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const moodCounts = new Map<string, number>();
  for (const mem of memories) {
    if (mem.mood) {
      moodCounts.set(mem.mood, (moodCounts.get(mem.mood) || 0) + 1);
    }
  }
  const sortedMoods = Array.from(moodCounts.entries())
    .map(([mood, count]) => ({ mood, count }))
    .sort((a, b) => b.count - a.count);

  const topLocPhrase =
    topLocations.length > 0
      ? `Most of your saved belongings are kept around ${topLocations[0].location}.`
      : 'Add locations to your belongings to reveal your top storage spots.';

  const spokenBriefing = `You have ${belongings.length} tracked belongings and ${memories.length} saved photo memories. ${topLocPhrase}`;

  return {
    topLocations,
    topCategory: sortedCategories[0] || null,
    topMood: sortedMoods[0] || null,
    spokenBriefing,
  };
}

/**
 * Generates and downloads a self-contained HTML keepsake Memory & Belongings Book for every user.
 */
export function downloadKeepsakeMemoryBook(
  belongings: Belonging[],
  memories: Memory[],
  ownerName = 'Dhairya'
): void {
  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Findly Keepsake Book — ${escapeHtml(ownerName)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #FAFCFF; color: #172439; margin: 0; padding: 32px; }
  .header { border-bottom: 2px solid #DCE5F2; padding-bottom: 16px; margin-bottom: 28px; }
  .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #293B59; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; }
  h1 { margin: 10px 0 4px; font-size: 28px; }
  h2 { margin: 28px 0 12px; font-size: 20px; color: #293B59; border-bottom: 1px solid #DCE5F2; padding-bottom: 6px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
  .card { background: #fff; border: 1px solid #DCE5F2; border-radius: 16px; padding: 16px; page-break-inside: avoid; }
  .card img { width: 100%; height: 150px; object-fit: cover; border-radius: 10px; margin-bottom: 10px; background: #F2F6FC; }
  .meta { font-size: 12px; color: #647DAB; margin-bottom: 6px; font-weight: 600; }
  .title { font-size: 16px; font-weight: 800; margin: 0 0 6px; }
  .desc { font-size: 13px; color: #475D7D; line-height: 1.5; margin: 0; }
</style>
</head>
<body>
  <div class="header">
    <span class="badge">FINDLY — EVERYTHING, FREE.</span>
    <h1>${escapeHtml(ownerName)}'s Memory &amp; Belongings Book</h1>
    <p class="meta">Exported on ${new Date().toLocaleDateString()} · ${memories.length} Memories · ${belongings.length} Tracked Belongings</p>
  </div>
  <h2>Saved Photo Memories (${memories.length})</h2>
  <div class="grid">
    ${memories
      .map(
        (m) => `<div class="card">
      ${m.photoUrl ? `<img src="${escapeHtml(m.photoUrl)}" alt="${escapeHtml(m.title)}" />` : ''}
      <div class="meta">${escapeHtml(m.date)}${m.mood ? ` · ${escapeHtml(m.mood)}` : ''}${m.locationName ? ` · ${escapeHtml(m.locationName)}` : ''}</div>
      <div class="title">${escapeHtml(m.title)}</div>
      <p class="desc">${escapeHtml(m.description || '')}</p>
    </div>`
      )
      .join('')}
  </div>
  <h2>Tracked Belongings Directory (${belongings.length})</h2>
  <div class="grid">
    ${belongings
      .map(
        (b) => `<div class="card">
      ${b.photoUrl ? `<img src="${escapeHtml(b.photoUrl)}" alt="${escapeHtml(b.name)}" />` : ''}
      <div class="meta">${escapeHtml(b.category)} · Last kept: ${escapeHtml(b.lastKnownLocation)}</div>
      <div class="title">${escapeHtml(b.name)}</div>
      <p class="desc">${escapeHtml(b.description || '')}</p>
    </div>`
      )
      .join('')}
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Findly-Keepsake-Book-${getLocalDateString()}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getLocalDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

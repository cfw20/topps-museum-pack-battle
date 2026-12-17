function v(id, name, serial, hobby, hattrick) {
  const odds = {}
  if (hobby != null) odds.hobby = hobby
  if (hattrick != null) odds.hattrick = hattrick
  return { id, name, serial, odds }
}

function set(meta, versions) {
  return { ...meta, versions }
}

export const SETS = {
  base: set(
    { name: 'Base', category: 'base', slot: 'parallel', presentation: 'standard', signatures: 0, swatches: 0, flags: [] },
    [
      v('gold', 'Gold', 249, 2),
      v('sapphire', 'Sapphire', 150, 2),
      v('amethyst', 'Amethyst', 99, 3),
      v('ruby', 'Ruby', 75, 4),
      v('turquoise', 'Turquoise', 50, 6),
      v('topaz', 'Blue Topaz', 25, 12),
      v('black', 'Black Diamond', 10, 30),
      v('diamond', 'Diamond', 5, 59),
      v('emerald', 'Emerald', 1, 294),
    ],
  ),
  roll: set(
    { name: 'Roll of Honor', category: 'insert', slot: 'insert', presentation: 'honor', signatures: 0, swatches: 0, flags: ['roll'] },
    [
      v('gold', 'Gold', 249, 24),
      v('sapphire', 'Sapphire', 150, 40),
      v('amethyst', 'Amethyst', 99, 60),
      v('turquoise', 'Turquoise', 50, 118),
      v('topaz', 'Blue Topaz', 25, 237),
      v('black', 'Black Diamond', 10, 600),
      v('diamond', 'Diamond', 5, 1282),
      v('emerald', 'Emerald', 1, 5640),
    ],
  ),
  grail: set(
    { name: 'The Grail', category: 'insert', slot: 'insert', presentation: 'grail', signatures: 0, swatches: 0, flags: ['grail'] },
    [v('grail', 'The Grail', null, 576)],
  ),
  archival: set(
    { name: 'Archival Autographs', category: 'auto', slot: 'auto', presentation: 'standard', signatures: 1, swatches: 0, flags: [] },
    [
      v('base', 'Base', null, 6, 49),
      v('sapphire', 'Sapphire', 150, 9, 27),
      v('amethyst', 'Amethyst', 99, 11, 13),
      v('ruby', 'Ruby', 75, 14, 16),
      v('citrine', 'Citrine', 60, 16, 19),
      v('turquoise', 'Turquoise', 50, 17, 19),
      v('topaz', 'Blue Topaz', 25, 31, 35),
      v('black', 'Black Diamond', 10, 74, 85),
      v('diamond', 'Diamond', 5, 135, 153),
      v('emerald', 'Emerald', 1, 614, 674),
    ],
  ),
  'rookie-auto': set(
    { name: 'Museum Rookie Autographs', category: 'auto', slot: 'auto', presentation: 'standard', signatures: 1, swatches: 0, flags: ['rookieSet'] },
    [
      v('base', 'Base', null, 16, 43),
      v('sapphire', 'Sapphire', 150, 31, 21),
      v('amethyst', 'Amethyst', 99, 41, 47),
      v('ruby', 'Ruby', 75, 49, 56),
      v('turquoise', 'Turquoise', 50, 66, 76),
      v('topaz', 'Blue Topaz', 25, 121, 140),
      v('black', 'Black Diamond', 10, 300, 337),
      v('diamond', 'Diamond', 5, 600, 674),
      v('hattrick', 'Hat-Trick', 3, 1008, 1156),
      v('emerald', 'Emerald', 1, 2820, 4044),
    ],
  ),
  'framed-auto': set(
    { name: 'Museum Framed Autographs', category: 'auto', slot: 'auto', presentation: 'framed', signatures: 1, swatches: 0, flags: ['framed'] },
    [
      v('base', 'Base', null, 32, 119),
      v('ruby', 'Ruby', 75, 33, 111),
      v('turquoise', 'Turquoise', 50, 46, 52),
      v('topaz', 'Blue Topaz', 25, 63, 73),
      v('black', 'Black Diamond', 10, 140, 159),
      v('emerald', 'Emerald', 1, 1410, 1618),
    ],
  ),
  showpiece: set(
    { name: 'Showpiece Signatures', category: 'auto', slot: 'auto', presentation: 'showpiece', signatures: 1, swatches: 0, flags: [] },
    [v('base', 'Showpiece', null, 37, 121)],
  ),
  'legendary-ink': set(
    { name: 'Legendary Ink Framed Autographs', category: 'auto', slot: 'auto', presentation: 'framed', signatures: 1, swatches: 0, flags: ['framed'] },
    [
      v('base', 'Base', null, 79, 90),
      v('black', 'Black Diamond', 10, 196, 225),
      v('emerald', 'Emerald', 1, 2015, 2022),
    ],
  ),
  marks: set(
    { name: 'Marks of Excellence', category: 'auto', slot: 'auto', presentation: 'marks', signatures: 1, swatches: 0, flags: [] },
    [
      v('green', 'Green', 99, 179, 203),
      v('gold', 'Gold', 50, 291, 34),
      v('orange', 'Orange', 25, 235, 80),
      v('purple', 'Purple', 10, 392, 450),
      v('red', 'Red', 5, 1763, 289),
      v('black', 'Black', 1, 4029, 4044),
    ],
  ),
  'dual-auto': set(
    { name: 'Archival Dual Autographs', category: 'auto', slot: 'auto', presentation: 'dual', signatures: 'subjects', swatches: 0, flags: [] },
    [
      v('base', 'Base', null, 159, 180),
      v('emerald', 'Emerald', 1, 2350, 2696),
    ],
  ),
  marbleized: set(
    { name: 'Museum Marbleized Autographs', category: 'auto', slot: 'auto', presentation: 'marble', signatures: 1, swatches: 0, flags: ['marble'], hatTrickOnly: true },
    [
      v('base', 'Base', null, null, 10),
      v('turquoise', 'Turquoise', 50, null, 10),
      v('topaz', 'Blue Topaz', 25, null, 12),
      v('black', 'Black Diamond', 10, null, 24),
      v('emerald', 'Emerald', 1, null, 232),
    ],
  ),
  'triple-auto': set(
    { name: 'Hat-Trick Triple Autographs', category: 'auto', slot: 'auto', presentation: 'triple', signatures: 'subjects', swatches: 0, flags: [], hatTrickOnly: true },
    [
      v('base', 'Base', null, null, 56),
      v('black', 'Black Diamond', 10, null, 69),
      v('emerald', 'Emerald', 1, null, 578),
    ],
  ),
  'supreme-script': set(
    { name: 'Supreme Script Legendary Autographed Book', category: 'book', slot: 'auto', presentation: 'book', signatures: 'subjects', swatches: 0, flags: ['book'] },
    [
      v('base', 'Base', null, 7050, 8088),
      v('emerald', 'Emerald', 1, 28200),
    ],
  ),
  meaningful: set(
    { name: 'Meaningful Material Single Relics', category: 'relic', slot: 'relic', presentation: 'swatch', signatures: 0, swatches: 1, flags: [] },
    [
      v('base', 'Base', null, 6, 7),
      v('gold', 'Gold', 249, 7, 6),
      v('pink', 'Pink Sapphire', 199, 8, 9),
      v('sapphire', 'Sapphire', 150, 9, 10),
      v('amethyst', 'Amethyst', 99, 13, 15),
      v('ruby', 'Ruby', 75, 16, 19),
      v('turquoise', 'Turquoise', 50, 24, 27),
      v('topaz', 'Blue Topaz', 25, 83, 17),
      v('black', 'Black Diamond', 10, 103, 118),
      v('emerald', 'Emerald', 1, 1008, 1156),
    ],
  ),
  'jumbo-relic': set(
    { name: 'Momentous Material Jumbo Relics', category: 'relic', slot: 'relic', presentation: 'jumbo', signatures: 0, swatches: 1, flags: ['jumbo'] },
    [
      v('amethyst', 'Amethyst', 99, 32, 36),
      v('ruby', 'Ruby', 75, 36, 41),
      v('turquoise', 'Turquoise', 50, 50, 57),
      v('topaz', 'Blue Topaz', 25, 99, 113),
      v('black', 'Black Diamond', 10, 248, 279),
      v('emerald', 'Emerald', 1, 2170, 2696),
    ],
  ),
  'dual-relic': set(
    { name: 'Single Player Swatches Dual Relics', category: 'relic', slot: 'relic', presentation: 'swatch', signatures: 0, swatches: 2, flags: [] },
    [
      v('base', 'Base', null, 29, 33),
      v('turquoise', 'Turquoise', 50, 53, 61),
      v('topaz', 'Blue Topaz', 25, 106, 121),
      v('black', 'Black Diamond', 10, 264, 300),
      v('emerald', 'Emerald', 1, 2564, 2696),
    ],
  ),
  'rookie-relic': set(
    { name: 'Museum Rookie Relics', category: 'relic', slot: 'relic', presentation: 'swatch', signatures: 0, swatches: 1, flags: ['rookieSet'] },
    [
      v('base', 'Base', null, 42, 48),
      v('turquoise', 'Turquoise', 50, 82, 95),
      v('topaz', 'Blue Topaz', 25, 148, 169),
      v('black', 'Black Diamond', 10, 372, 426),
      v('emerald', 'Emerald', 1, 3134, 4044),
    ],
  ),
  'triple-relic': set(
    { name: 'Single Player Triple Relics', category: 'relic', slot: 'relic', presentation: 'swatch', signatures: 0, swatches: 3, flags: [] },
    [
      v('base', 'Base', null, 54, 61),
      v('turquoise', 'Turquoise', 50, 74, 86),
      v('topaz', 'Blue Topaz', 25, 148, 169),
      v('black', 'Black Diamond', 10, 310, 352),
      v('emerald', 'Emerald', 1, 2564, 2696),
    ],
  ),
  'home-away-relic': set(
    { name: 'Home/Away Dual Relics', category: 'relic', slot: 'relic', presentation: 'swatch', signatures: 0, swatches: 2, flags: [] },
    [
      v('base', 'Base', null, 164, 189),
      v('topaz', 'Blue Topaz', 25, 297, 337),
      v('black', 'Black Diamond', 10, 743, 809),
      v('emerald', 'Emerald', 1, 7050, 8088),
    ],
  ),
  'legacy-boot': set(
    { name: 'Legacy Boot Relics', category: 'relic', slot: 'relic', presentation: 'boot', signatures: 0, swatches: 1, flags: ['boot'] },
    [v('base', 'Boot', null, 232, 270)],
  ),
  nameplate: set(
    { name: 'Museum Nameplate Relics', category: 'relic', slot: 'relic', presentation: 'nameplate', signatures: 0, swatches: 1, flags: ['nameplate'] },
    [v('base', 'Nameplate', null, 478, 540)],
  ),
  'curated-collar': set(
    { name: 'Curated Collars Relics', category: 'relic', slot: 'relic', presentation: 'collar', signatures: 0, swatches: 1, flags: ['collar'] },
    [v('base', '1/1', 1, 2820, 4044)],
  ),
  foundation: set(
    { name: 'UEFA Foundation Patch Cards', category: 'relic', slot: 'relic', presentation: 'patch', signatures: 0, swatches: 1, flags: ['patch'] },
    [v('base', '1/1', 1, 3525, 4044)],
  ),
  'supreme-materials': set(
    { name: 'Supreme Materials Relic Book', category: 'book', slot: 'relic', presentation: 'book', signatures: 0, swatches: 'subjects', flags: ['book'] },
    [
      v('base', 'Base', null, 7050, 8088),
      v('emerald', 'Emerald', 1, 28200),
    ],
  ),
  'museum-auto-relic': set(
    { name: 'Museum Autograph Relics', category: 'auto-relic', slot: 'auto-relic', presentation: 'swatch', signatures: 1, swatches: 1, flags: [] },
    [
      v('base', 'Base', null, 14, 8),
      v('gold', 'Gold', 249, 9, 10),
      v('pink', 'Pink Sapphire', 199, 7, 9),
      v('sapphire', 'Sapphire', 150, 8, 9),
      v('amethyst', 'Amethyst', 99, 10, 12),
      v('ruby', 'Ruby', 75, 11, 13),
      v('turquoise', 'Turquoise', 50, 14, 16),
      v('topaz', 'Blue Topaz', 25, 24, 27),
      v('black', 'Black Diamond', 10, 55, 62),
      v('emerald', 'Emerald', 1, 504, 578),
    ],
  ),
  'jumbo-auto': set(
    { name: 'Momentous Material Jumbo Autographs', category: 'auto-relic', slot: 'auto-relic', presentation: 'jumbo', signatures: 1, swatches: 1, flags: ['jumbo'] },
    [
      v('base', 'Base', null, 21, 23),
      v('turquoise', 'Turquoise', 50, 33, 38),
      v('topaz', 'Blue Topaz', 25, 50, 58),
      v('black', 'Black Diamond', 10, 113, 131),
      v('emerald', 'Emerald', 1, 1085, 1348),
    ],
  ),
  'swatch-dual-auto': set(
    { name: 'Signature Swatches Dual Relic Autographs', category: 'auto-relic', slot: 'auto-relic', presentation: 'swatch', signatures: 1, swatches: 2, flags: [] },
    [
      v('base', 'Base', null, 37, 42),
      v('turquoise', 'Turquoise', 50, 56, 64),
      v('topaz', 'Blue Topaz', 25, 112, 129),
      v('black', 'Black Diamond', 10, 211, 246),
      v('emerald', 'Emerald', 1, 2015, 2022),
    ],
  ),
  'rookie-auto-relic': set(
    { name: 'Museum Rookie Autograph Relics', category: 'auto-relic', slot: 'auto-relic', presentation: 'swatch', signatures: 1, swatches: 1, flags: ['rookieSet'] },
    [
      v('base', 'Base', null, 46, 53),
      v('turquoise', 'Turquoise', 50, 91, 104),
      v('topaz', 'Blue Topaz', 25, 182, 208),
      v('black', 'Black Diamond', 10, 513, 506),
      v('emerald', 'Emerald', 1, 4700, 4044),
    ],
  ),
  'home-away-auto': set(
    { name: 'Home/Away Dual Relic Autographs', category: 'auto-relic', slot: 'auto-relic', presentation: 'swatch', signatures: 1, swatches: 2, flags: [] },
    [
      v('base', 'Base', null, 487, 540),
      v('topaz', 'Blue Topaz', 25, 724, 809),
      v('black', 'Black Diamond', 10, 1763, 2022),
      v('emerald', 'Emerald', 1, 9400, 8088),
    ],
  ),
  'hattrick-relic': set(
    { name: 'Hat-Trick Autograph Relics', category: 'auto-relic', slot: 'auto-relic', presentation: 'swatch', signatures: 1, swatches: 1, flags: [], hatTrickOnly: true },
    [
      v('base', 'Base', null, null, 42),
      v('topaz', 'Blue Topaz', 25, null, 66),
      v('black', 'Black Diamond', 10, null, 118),
      v('emerald', 'Emerald', 1, null, 1156),
    ],
  ),
  'legacy-laces': set(
    { name: 'Legacy Laces Autograph Relics', category: 'auto-relic', slot: 'auto-relic', presentation: 'laces', signatures: 1, swatches: 1, flags: ['laces'] },
    [v('base', '1/1', 1, 1282, 1348)],
  ),
  'collar-auto': set(
    { name: 'Curated Collars Autograph Relics', category: 'auto-relic', slot: 'auto-relic', presentation: 'collar', signatures: 1, swatches: 1, flags: ['collar'] },
    [v('base', '1/1', 1, 2015, 2022)],
  ),
  'framed-patch': set(
    { name: 'Museum Framed Autograph Patch Cards', category: 'auto-relic', slot: 'auto-relic', presentation: 'patch', signatures: 1, swatches: 1, flags: ['framed', 'patch'] },
    [v('base', '1/1', 1, 2564, 2696)],
  ),
  'kit-book': set(
    { name: 'Kit Construction Triple Relic Autograph Book', category: 'book', slot: 'auto-relic', presentation: 'book', signatures: 1, swatches: 3, flags: ['book'], hobbyOnly: true },
    [v('base', '1/1', 1, 14100)],
  ),
  'supreme-script-relic': set(
    { name: 'Supreme Script Legendary Autographed Relic Book', category: 'book', slot: 'auto-relic', presentation: 'book', signatures: 'subjects', swatches: 'subjects', flags: ['book'] },
    [
      v('base', 'Base', null, 7050, 8088),
      v('emerald', 'Emerald', 1, 28200),
    ],
  ),
}

export const RAW_BASE = { id: 'base', name: 'Base', serial: null, odds: {} }

export function entriesFor(slot, format) {
  const entries = []
  for (const [key, subset] of Object.entries(SETS)) {
    if (subset.slot !== slot) continue
    for (const version of subset.versions) {
      const odds = version.odds[format]
      if (odds == null) continue
      entries.push({ subset: key, version, weight: 1 / odds })
    }
  }
  return entries
}

export function oddsReport() {
  const groups = []
  for (const format of ['hobby', 'hattrick']) {
    for (const slot of ['parallel', 'insert', 'auto', 'relic', 'auto-relic']) {
      const entries = entriesFor(slot, format)
      const sum = entries.reduce((total, entry) => total + entry.weight, 0)
      groups.push({
        format,
        slot,
        expectedHits: Number(sum.toFixed(3)),
        rows: entries
          .map((entry) => ({
            subset: entry.subset,
            name: SETS[entry.subset].name,
            version: entry.version.name,
            serial: entry.version.serial,
            published: entry.version.odds[format],
            slotShare: sum ? entry.weight / sum : 0,
          }))
          .sort((a, b) => a.published - b.published),
      })
    }
  }
  return {
    product: '2025-26 Topps Museum Collection UEFA Club Competitions',
    structure: {
      hobby: '8 cards with exactly 4 numbered cards: 4 unnumbered base cards, 1 numbered base parallel, and 3 serial-numbered hits (autograph, relic, autograph relic). An unnumbered base hit is upgraded to a numbered parallel of that same subset. Roll of Honor or The Grail (about 1 box in 10) replaces one plain base and is unnumbered in the hobby box, so the box still has exactly 4 numbered cards. Hat-Trick packs and the Museum Gold Jackpot are not normal hobby boxes and can carry more serials.',
      hattrick: '3 cards: 1 autograph, 1 relic, 1 autograph relic. Marbleized Autographs, Triple Autographs, and Hat-Trick Autograph Relics are exclusive to this format.',
      vault: 'Single Vault Pack, 4 cards: 2 base cards (one of them is sometimes the numbered parallel), 1 autograph, and 1 relic.',
      rookie: 'Rookie Spotlight, 6 cards: rookie base cards, a rookie numbered parallel, a Museum Rookie Autograph, a Museum Rookie Relic, and a Museum Rookie Autograph Relic.',
      relic: 'Relic Hunter, 6 cards: 1 base, 1 numbered parallel, 2 relics, 1 guaranteed special relic (nameplate, boot, collar, laces, foundation patch, or framed patch), and 1 autograph relic.',
      legends: 'Legends Vault, 5 cards: a Roll of Honor, a Legendary Ink autograph, a legend relic, a legend numbered parallel, and a legend autograph.',
      'mini-case': '4 Hobby Boxes. Each box keeps the hobby recipe: exactly 4 numbered cards (1 numbered base parallel and 3 numbered hits).',
      case: 'Full case break, 8 Hobby Boxes, with a case-hit tracker on the summary.',
      pyt: 'Pick-Your-Club break of 4 Hobby Boxes. Cards from your 1–3 clubs score ×2.',
      jackpot: 'Museum Gold Jackpot Box: 7 autographs numbered /7 and one Emerald 1/1. Natural hobby odds are 1:400. High-Roller wagers are 1:40. The store can force one in sandbox mode.',
    },
    groups,
  }
}

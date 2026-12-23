import type { GramPanchayat, WorkItem } from '../types/portal';

export type NormalizedWorkItem = WorkItem & {
  /** Fallback GP display name extracted from Scheme 07 work_title when not in master GP list */
  _sch07GpName?: string;
};

const TWO_WORD_PREFIX = '(?:बड़े|बडे|छोटे|नया|पुराना)';
const GP_TOKEN = `(?:${TWO_WORD_PREFIX}\\s+[^\\s,।()]+|[^\\s,।()]+(?:\\s*-\\s*\\d+)?)`;
const GP_PANCHAYAT_RE = new RegExp(
  `(?:ग्राम\\s*पंचायत|ग्रा\\.?\\s*पं?\\.?)\\s+(?:व\\s+(?:विकास\\s*खण्ड|विकासखण्ड|जनपद\\s*पंचायत)\\s+)?(?:\\d+\\s+)?(${GP_TOKEN})`
);
const GRAM_RE = new RegExp(`ग्राम\\s+(${GP_TOKEN})`);

/**
 * Extracts the Gram Panchayat name from a Scheme 07 work_title.
 */
export function extractScheme07GpFromTitle(title: string): string {
  if (!title) return '';

  const m1 = title.match(GP_PANCHAYAT_RE);
  if (m1?.[1]) {
    const candidate = m1[1].replace(/[,।]+$/, '').trim();
    if (candidate && candidate !== 'व' && candidate !== 'के') {
      return candidate;
    }
  }

  const m2 = title.match(GRAM_RE);
  if (m2?.[1]) {
    const candidate = m2[1].replace(/[,।]+$/, '').trim();
    if (candidate && candidate !== 'पंचायत') {
      return candidate;
    }
  }

  return '';
}

function normalizeHindiGp(name: string): string {
  return String(name || '')
    .replace(/\u093C/g, '') // nukta
    .replace(/ढ़/g, 'ढ')
    .replace(/ड़/g, 'ड')
    .replace(/ज़/g, 'ज')
    .replace(/ू/g, 'ु')
    .replace(/ी/g, 'ि')
    .replace(/[शष]/g, 'स')
    .replace(/ं/g, 'न')
    .replace(/[-\s]+0?(\d+)$/, '0$1')
    .replace(/[-\s]+/g, '')
    .trim();
}

/**
 * For Scheme 07 (SCH-07) ONLY, derives the Gram Panchayat from `work_title`
 * and maps it to the matching master GramPanchayat (or provides `_sch07GpName`).
 * Other schemes are returned untouched.
 */
export function normalizeScheme07Work(
  work: WorkItem,
  gramPanchayats: GramPanchayat[]
): NormalizedWorkItem {
  if (work.scheme_id !== 'SCH-07') {
    return work;
  }

  const extracted = extractScheme07GpFromTitle(work.work_title);
  if (!extracted) {
    return {
      ...work,
      gram_panchayat_id: '',
    };
  }

  const normExtracted = normalizeHindiGp(extracted);
  if (!normExtracted) {
    return work;
  }

  const sameBlockGps = gramPanchayats.filter((g) => g.block_id === work.block_id);
  const pools = sameBlockGps.length > 0 ? [sameBlockGps, gramPanchayats] : [gramPanchayats];

  let matched: GramPanchayat | undefined;
  for (const pool of pools) {
    matched =
      pool.find((g) => normalizeHindiGp(g.name_hi) === normExtracted) ||
      pool.find((g) => normalizeHindiGp(g.name_hi) === `${normExtracted}01`);
    if (matched) break;
  }

  if (matched) {
    return {
      ...work,
      block_id: matched.block_id,
      gram_panchayat_id: matched.id,
    };
  }

  return {
    ...work,
    _sch07GpName: extracted,
  };
}

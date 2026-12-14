/**
 * Client-safe constants and everyday starter question pool shared between the
 * homepage guest Master dialog (`HomeMasterChatCard.tsx`) and the stateless
 * server route (`/api/master/guest`).
 *
 * Kept separate from `guestChat.ts` so client bundles never pull in Node `fs`.
 */

/** Maximum user turns allowed in a single guest homepage session (5–10 range). */
export const GUEST_MAX_TURNS = 8
export const GUEST_MAX_USER_CHARS = 500
export const GUEST_MAX_ASSISTANT_CHARS = 1500
export const GUEST_IP_RATE_LIMIT_MAX = 30
export const GUEST_IP_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000

export interface GuestStarterQuestion {
  zh: string
  en: string
}

/**
 * 26 relatable, everyday real-life questions for homepage visitors.
 * The dialog picks 3 at random on mount so each visit feels fresh and grounded.
 */
export const GUEST_STARTER_QUESTIONS: readonly GuestStarterQuestion[] = [
  { zh: '最近投資不太順，幫我算一下。', en: 'My investments have been rough lately — can you take a look?' },
  { zh: '他為什麼還不回我訊息？', en: 'Why haven’t they replied to my message yet?' },
  { zh: '今年財運如何，有什麼要注意的？', en: 'How is my financial luck this year, and what should I watch out for?' },
  { zh: '這份工作要不要換，現在是好時機嗎？', en: 'Should I switch jobs now, or is it better to wait?' },
  { zh: '我們兩個到底合不合適？', en: 'Are the two of us actually a good match?' },
  { zh: '最近總覺得諸事不順，什麼時候能轉運？', en: 'Everything feels stuck lately — when will things turn around?' },
  { zh: '想做副業或創業，下半年有機會嗎？', en: 'Thinking about starting a side business — is the second half of this year good for it?' },
  { zh: '前任還會不會回來找我？', en: 'Will my ex reach out to me again?' },
  { zh: '年底前有機會升職或加薪嗎？', en: 'Do I have a shot at a promotion or raise before the year ends?' },
  { zh: '跟合夥人意見不合，這筆合作能成嗎？', en: 'My partner and I disagree — will this deal work out?' },
  { zh: '今年有機會脫單遇到正緣嗎？', en: 'Will I meet the right person this year?' },
  { zh: '打算買房或搬家，最近適合動嗎？', en: 'Planning to buy a home or move — is now a good time?' },
  { zh: '對方現在心裡對我是什麼想法？', en: 'What is the other person really thinking about me right now?' },
  { zh: '明年的事業運勢整體怎麼樣？', en: 'What does my career outlook look like for next year?' },
  { zh: '手頭這筆錢現在適合穩健還是進取？', en: 'Should I play it safe or take a bolder approach with my money right now?' },
  { zh: '剛面試完，這次能順利拿到 Offer 嗎？', en: 'Just finished an interview — will I get the offer?' },
  { zh: '最近跟另一半常吵架，感情能走下去嗎？', en: 'We’ve been arguing a lot lately — can this relationship last?' },
  { zh: '這次考試或考證能順利通過嗎？', en: 'Will I pass my upcoming exam or certification?' },
  { zh: '身邊是不是有小人，職場上該怎麼防？', en: 'Is someone working against me at work, and how should I handle it?' },
  { zh: '去外地或換個城市發展，適合我嗎？', en: 'Would relocating to another city be a good move for me?' },
  { zh: '借出去的錢或拖欠的款項能收回來嗎？', en: 'Will I get back the money that’s owed to me?' },
  { zh: '這段曖昧關係還值得繼續等嗎？', en: 'Is this situationship worth waiting for?' },
  { zh: '下半年最大的機會在哪個方向？', en: 'Where is my biggest opportunity in the coming months?' },
  { zh: '最近睡不好、心裡很亂，幫我看看怎麼回事。', en: 'I’ve been restless and losing sleep lately — what’s going on?' },
  { zh: '兩個選擇都很糾結，幫我看看該選哪邊？', en: 'I’m torn between two choices — which way should I lean?' },
  { zh: '最近家裡事多，家運和長輩健康要注意什麼？', en: 'A lot has been happening at home — anything to watch for regarding family health?' },
]

/**
 * Randomly selects `count` distinct starter questions using Fisher-Yates shuffle.
 */
export function pickRandomStarterQuestions(
  count = 3,
  rng: () => number = Math.random,
): GuestStarterQuestion[] {
  const pool = [...GUEST_STARTER_QUESTIONS]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, Math.min(count, pool.length))
}

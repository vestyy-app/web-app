import type { Locale } from "@/i18n/config"

// Replace these values only with confirmed campaign details.
export const giveaway = {
  amount: 1000,
  channel: { fr: "[canal]", en: "[channel]", ar: "[وسيلة التواصل]" },
  payment: {
    fr: "[mode de paiement]",
    en: "[payment method]",
    ar: "[طريقة الدفع]",
  },
  rulesUrl: null as string | null,
}

export function giveawayValues(locale: Locale) {
  return {
    amount: new Intl.NumberFormat(locale).format(giveaway.amount),
    channel: giveaway.channel[locale],
    payment: giveaway.payment[locale],
  }
}

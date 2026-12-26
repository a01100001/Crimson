/** from eight in the evening until six in the morning, by the clock of the phone that's in your hand */
export const isNight = (at = new Date()) => at.getHours() >= 20 || at.getHours() < 6;

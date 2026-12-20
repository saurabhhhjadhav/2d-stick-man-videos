# How every What-If episode is written

One impossible-sounding challenge per video, told by our yellow-shirt stickman. 60-90 s after the 1.1x speed-up
(about 1,000-1,300 characters of `tts`). Hindi like talking to a friend.

## The beats (money challenges)
1. **Hook, first 5 s:** set the challenge and the stakes, never the ending. Make the viewer doubt he can do it.
   ✅ "अगर तुम्हें 10,000 करोड़ मिलें… लेकिन 30 दिन में एक-एक रुपया खर्च करना है।"
   ❌ "आखिरी 1 रुपया कहाँ गया…" (gives away that he finishes)
2. **Rules + threat:** what is not allowed, and "एक रुपया भी बचा तो सब वापस".
3. **Shock math:** per day / per hour / per minute. "क्या तुम कर पाओगे?"
4. **Rookie phase:** big, fun purchases (cars, flat, jet) that barely move the counter. Then a panic beat: "अभी भी 93% बाकी".
5. **The idea:** "चीज़ें नहीं… पूरी दुकानें" and the counter starts crashing (mall, yacht, island, stadium, hotels).
6. **Doubt again:** "5 दिन बचे… ये नामुमकिन है".
7. **Last-minute twist:** one small relatable buy leaves exactly ₹1, the clock is about to hit midnight, then a race for a ₹1 toffee. Counter hits ₹0.
8. **End card:** a comment question ("तुम सबसे पहले क्या खरीदते?").

About every 4th-5th episode, end differently (fails by ₹1, or a cliffhanger) so viewers can never be sure.

## Writing rules
- `tts`: Devanagari, numbers written as words ("दस हज़ार करोड़"), "डे वन" for Day 1. Ellipses (…) are fine: they become pauses.
- `caps`: 1-3 words per chunk, exactly one `*yellow` word, digits allowed ("*10,000 करोड़"). Start a chunk with a spoken word when you can.
- `scenes[].at` / `from` / `coin_at` must be words that are actually in that line's `tts` (the pipeline checks).
- `spend` values (in rupees) must add up to exactly `balance` (the pipeline checks and refuses to publish otherwise).
- A new scene every line; don't repeat the same item twice in a row. Use `"day": N` on buy/shop scenes to show the calendar chip.
- Prices are story estimates: say so in the YouTube description ("Prices are rough estimates").
- No real brand logos or names on screen; no real people.

## Adding a new item to buy
Add a function to `ITEMS` in `engine/src/scenes.js` (draw the backdrop and the item around y 400-1150), then use
`{"type": "buy", "item": "<name>", ...}` in an episode. Test with `--estimate --no-upload` and look at the contact sheet.

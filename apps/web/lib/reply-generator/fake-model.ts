/**
 * Canned replies for trying the reply generator with no Claude key
 * (REPLY_TOOL_FAKE_AI=1, development and screenshots only).
 */

import type { DraftModel } from "@reviewiro/core";

export const fakeReplyModel: DraftModel = async ({ system, messages }) => {
  await new Promise((r) => setTimeout(r, 1200));
  const signOff = system.match(/sign-off on its own line: (.+)/)?.[1];
  const reviews = [...messages[0]!.content.matchAll(/<review number="\d+" stars="(\d)"(?: reviewer="([^"]+)")?>\n([\s\S]*?)\n<\/review>/g)];
  const replies = reviews.map(([, stars, name, text]) => {
    const hi = name ? `Hi ${name}, ` : "";
    let body: string;
    if (/¡|lugar/.test(text ?? "")) body = `¡Hola ${name ?? ""}! Muchas gracias por tus palabras. Nos alegra mucho que hayas disfrutado los chilaquiles y la atención del equipo. ¡Te esperamos pronto!`;
    else if (text?.startsWith("(no words")) body = `${hi}thank you so much for the five stars! It means a lot to our whole team.`;
    else if (Number(stars) <= 3) body = `${hi}thank you for telling us, and I'm sorry your visit fell short. That's not the experience we want for anyone. I'd really like to hear more and make it right, so please reach out to us directly when you have a moment.`;
    else if (Number(stars) === 4) body = `${hi}thank you for the kind words! We're glad you loved the patio and the coffee, and we hear you on the portion size. We'll pass that along to the kitchen.`;
    else body = `${hi}thank you for the wonderful review! We're so glad you enjoyed the pancakes and that Tyler took good care of you. We can't wait to welcome you and the whole family back soon.`;
    return signOff ? `${body}\n\n${signOff}` : body;
  });
  return JSON.stringify({ replies });
};

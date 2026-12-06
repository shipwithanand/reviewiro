import Image from "next/image";
import { InView } from "./InView";

const notes = [
  { title: "Every review in one list", body: "New, waiting on you, or already posted. Nothing slips by." },
  { title: "A safe draft, already checked", body: "Each reply is checked against the rules for your type of business." },
  { title: "Approve from your phone", body: "The email link opens one screen with one big button. No sign-in." },
];

/** Real Reviewiro screens (with sample reviews), so visitors see what they'll use every day. */
export function ProductShots() {
  return (
    <div className="shots">
      <InView className="shots-stage">
        <figure className="shot-browser">
          <div className="shot-bar" aria-hidden="true">
            <span />
            <span />
            <span />
            <b>app.reviewiro.com/inbox</b>
          </div>
          <Image
            src="/product/inbox.webp"
            width={2560}
            height={1850}
            sizes="(max-width: 900px) 100vw, 900px"
            alt="The Reviewiro inbox: a list of Google reviews on the left, and on the right a review from Sarah M. with a privacy-safe reply and an Approve and post button."
          />
        </figure>
        <figure className="shot-phone">
          <Image
            src="/product/approve-phone.webp"
            width={780}
            height={1812}
            sizes="240px"
            alt="The approve screen on a phone: the review, the drafted reply and one Approve and post button."
          />
        </figure>
      </InView>
      <p className="shots-caption">Real Reviewiro screens, shown with sample reviews.</p>
      <ul className="shots-notes">
        {notes.map((n) => (
          <li key={n.title}>
            <span className="shots-tick" aria-hidden="true">✓</span>
            <div>
              <h3>{n.title}</h3>
              <p>{n.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

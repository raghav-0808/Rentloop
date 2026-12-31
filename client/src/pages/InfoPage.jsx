import { ArrowLeft, ArrowUpRight, CircleHelp, Mail, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const pages = {
  about: {
    eyebrow: "A BETTER WAY TO GET THE GOOD STUFF",
    title: <>Good things<br /><em>go around.</em></>,
    intro: "RentLoop is a neighborhood marketplace for the things we need for a little while—not forever.",
    sections: [
      ["A little less buying", "A camera for the weekend. A drill for an afternoon. A tent for the trip you’ve been planning. RentLoop helps people find useful things nearby without making every need a new purchase."],
      ["A little more sharing", "Owners can list items they’re ready to lend. Renters can discover them, request dates, and coordinate a hand-off. The best stuff is often already close by."],
      ["Built around neighbors", "RentLoop is designed to grow across cities, one useful listing and one thoughtful rental at a time. Own less. Experience more."],
    ],
  },
  "how-it-works": {
    eyebrow: "SIMPLE FROM BOTH SIDES",
    title: <>Pass it <em>around.</em></>,
    intro: "Rent something you need for a while, or share a useful thing you already own.",
    sections: [
      ["01 · Find your thing", "Search by item, category, or city. Check the listing details, rental price, deposit, and available dates."],
      ["02 · Request your dates", "Choose your rental period and send a request. The listing owner can accept or decline it. Dates and costs are confirmed on the booking."],
      ["03 · Meet and enjoy", "Coordinate a hand-off directly with the other member. Keep the item in good shape and agree on the return."],
      ["04 · Close the loop", "Once the rental is complete, eligible members can leave a review to help the next neighbor."],
    ],
  },
  contact: {
    eyebrow: "HERE TO HELP",
    title: <>Let’s keep<br /><em>in touch.</em></>,
    intro: "We want every rental to feel clear and considerate.",
    sections: [
      ["Questions about a rental?", "Sign in to review your booking or contact the other member through the details available to you. RentLoop does not currently include in-app messaging."],
      ["Need help with an account?", "For this development build, a staffed support inbox is not configured. If you’re evaluating the project, contact the project administrator through your usual channel."],
      ["A note about the current build", "Online payments, refunds, and dispute resolution are not enabled. Booking requests require a MongoDB replica set; the local standalone database cannot process transaction-backed booking changes."],
    ],
  },
  faq: {
    eyebrow: "A FEW THINGS TO KNOW",
    title: <>Good questions.<br /><em>Good answers.</em></>,
    intro: "A few practical details about using RentLoop.",
    faqs: [
      ["How do I rent an item?", "Open a listing, choose a start and end date, review the estimated cost, and send a request. The owner must accept it before the booking is confirmed."],
      ["How is the rental price calculated?", "The server calculates rental days from the selected dates and adds the listed security deposit and platform fee. The product page labels its breakdown as an estimate."],
      ["When do I pay?", "Payment processing is not currently implemented. A booking record does not mean a payment has been collected."],
      ["Can I list and rent with the same account?", "Yes. An account can browse, rent, and list items; there is no separate owner signup flow."],
      ["How do reviews work?", "Reviews can be submitted by eligible participants after a booking is marked completed."],
      ["Can I cancel or return a booking?", "Eligible pending or confirmed bookings can be cancelled. Dedicated return-request and inspection tools are not available in this build."],
      ["How do I report a problem?", "The current build supports dispute records, but not the full admin resolution workflow. Please do not treat it as an emergency or payment support service."],
    ],
  },
  privacy: {
    eyebrow: "YOUR INFORMATION MATTERS",
    title: <>Privacy, with<br /><em>care.</em></>,
    intro: "This development project uses account and listing details to provide marketplace features.",
    sections: [
      ["Account information", "The service stores your name, email, optional phone number, account role, and account status. Passwords are hashed on the server and are not stored in browser local storage."],
      ["Marketplace activity", "Listings, rental requests, favourites, reviews, notifications, and disputes are stored by the backend so those features can work."],
      ["Cookies and sessions", "Authentication uses an HTTP-only cookie. The browser client sends it to the configured API origin; it does not read or store the authentication token."],
      ["This is a project build", "A production privacy policy, data retention schedule, and data-subject request process have not been established. Do not enter sensitive personal information."],
    ],
  },
  terms: {
    eyebrow: "A FEW GROUND RULES",
    title: <>The fine print,<br /><em>kept simple.</em></>,
    intro: "These project terms describe the intended community experience, not a production legal agreement.",
    sections: [
      ["Be accurate and considerate", "Members should provide truthful listing details, respect agreed rental dates, and communicate clearly about hand-off and return."],
      ["Owners manage their items", "Owners are responsible for the accuracy of their listings and for deciding whether to accept a request. Renters should review product condition and costs before requesting."],
      ["No online payment protection", "This build does not process payments, collect deposits, or issue refunds. Any booking totals shown are estimates and do not represent a charge."],
      ["Development limitations", "A production dispute process, verified identities, insurance, payment handling, and complete return workflow are not available. Use this build for evaluation, not as a substitute for those protections."],
      ["Policies may change", "A production launch requires reviewed terms, privacy disclosures, and support processes. This page is informational and is not legal advice."],
    ],
  },
};

export default function InfoPage() {
  const { pathname } = useLocation();
  const page = pages[pathname.slice(1)] || pages.about;
  const isFaq = pathname === "/faq";
  const isContact = pathname === "/contact";

  return (
    <div className="rl-page rl-info-page">
      <div className="rl-container rl-info-container">
        <Link className="rl-back-link" to="/"><ArrowLeft size={15} /> Back to RentLoop</Link>
        <header className="rl-info-heading"><span className="rl-eyebrow">{isContact ? <Mail size={13} /> : isFaq ? <CircleHelp size={13} /> : <ShieldCheck size={13} />} {page.eyebrow}</span><h1>{page.title}</h1><p>{page.intro}</p></header>
        <div className="rl-info-content">
          {page.sections?.map(([title, body], index) => <section className="rl-info-section" key={title}><span className="rl-info-index">{String(index + 1).padStart(2, "0")}</span><div><h2>{title}</h2><p>{body}</p></div></section>)}
          {page.faqs?.map(([question, answer]) => <details className="rl-faq-item" key={question}><summary>{question}<span>+</span></summary><p>{answer}</p></details>)}
        </div>
        {!isContact && <Link className="rl-button rl-button-ghost" to="/explore">Explore the marketplace <ArrowUpRight size={15} /></Link>}
      </div>
    </div>
  );
}

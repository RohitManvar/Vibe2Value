import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";

export const metadata: Metadata = {
  title: "How it works",
  description: "How Vibe2Value turns a plain-language brief into a ranked list of creators.",
};

const STEPS = [
  ["Your brief becomes a vector", "A small language model (all-MiniLM-L6-v2) turns your words into 384 numbers that stand for their meaning. It runs on our own server, so no brief is sent to an AI provider."],
  ["It is compared with every creator", "Each creator’s bio and topics went through the same model. Close vectors mean similar content, even with no words in common. Creators who are too far from the brief are dropped, however much they sell."],
  ["Fit and sales are combined", "The score starts at 40% content fit and 60% sales record. Move the slider to change that balance for your campaign."],
  ["Unproven sellers move down", "Creators with less than $1,000 in monthly sales lose 40% of their score. Creators with no sales always come after those with some."],
];

const TIPS = [
  ["Fitness", "Home workouts for new mothers, calm and encouraging"],
  ["Makeup", "Drugstore makeup reviews for students on a budget"],
  ["Travel influencer", "Solo backpacking across Asia with cheap stays"],
];

const TERMS = [
  ["Content fit", "How close the creator’s content is to your brief, from 0 to 100."],
  ["Sales record", "A projected sales score from the source data, rescaled to run from 0 to 100. For generated profiles it comes from engagement and views."],
  ["Sales, 30 days", "The value of products sold through the creator in a month, often called GMV."],
  ["Brand profile", "Adds up to 5 points when a creator’s topic and audience match the brand. It never hides anyone."],
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[80rem] px-4 sm:px-8">
      <header className="flex h-16 items-center justify-between">
        <Logo />
        <Link href="/" className="-mr-3 flex h-11 items-center rounded-lg px-3 text-[15px] hover:bg-sunken">Search</Link>
      </header>
      <main className="max-w-3xl pb-24 text-[17px] leading-relaxed">
        <h1 className="mt-8 text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:mt-14 sm:text-6xl">From a feeling to a ranked list</h1>
        <p className="mt-6 text-xl leading-relaxed text-muted">
          Brands ask for “calm and minimal”. No creator profile says that. Vibe2Value matches on meaning, then puts the creators who sell at the top.
        </p>

        <h2 className="mt-14 text-2xl font-semibold tracking-tight">How a search works</h2>
        <ol className="mt-6 flex flex-col gap-7">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="grid grid-cols-[2rem_1fr]">
              <span className="font-semibold text-muted">{i + 1}</span>
              <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-muted">{body}</p></div>
            </li>
          ))}
        </ol>

        <h2 className="mt-14 text-2xl font-semibold tracking-tight">Writing a good brief</h2>
        <p className="mt-3 text-muted">Name the topic, the style and the audience. One word works, but a sentence works better.</p>
        <table className="mt-5 w-full text-left">
          <thead className="text-[15px] text-muted"><tr className="border-b border-line"><th className="py-2.5 pr-6 font-medium">Instead of</th><th className="py-2.5 font-medium">Try</th></tr></thead>
          <tbody>
            {TIPS.map(([bad, good]) => (
              <tr key={bad} className="border-b border-line align-top">
                <td className="py-3 pr-6 text-muted">{bad}</td>
                <td className="py-3"><Link href={`/?q=${encodeURIComponent(good)}`} className="underline decoration-line underline-offset-4 hover:decoration-ink">{good}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="mt-14 text-2xl font-semibold tracking-tight">What the numbers mean</h2>
        <dl className="mt-5">
          {TERMS.map(([term, def]) => (
            <div key={term} className="border-b border-line py-4 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
              <dt className="font-semibold">{term}</dt><dd className="text-muted">{def}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-14 text-2xl font-semibold tracking-tight">About the data</h2>
        <p className="mt-3 text-muted">
          This is a demo. The catalog has 685 sample creators: 186 supplied for the RoCathon hackathon and 499 generated for this project. The hackathon profiles do not list a platform or region, so they appear under “Not listed” in those filters. Sales for the generated profiles are estimated from their engagement and views.
        </p>
      </main>
    </div>
  );
}

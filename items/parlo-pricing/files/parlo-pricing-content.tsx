import type { ReactNode } from "react"

export interface ParloAddOn {
  label: string
  /** Added to the monthly price while the switch is on */
  price: number
  defaultOn?: boolean
}

export interface ParloPlan {
  name: string
  /** Monthly price with every add-on off */
  price: number
  /** The struck price is the live price times this (2 shows "half off") */
  compareFactor?: number
  currency?: string
  period: string
  addOns: ParloAddOn[]
  cta: { label: string; href: string }
  footnote?: ReactNode
}

export interface ParloFaq {
  question: string
  answer: ReactNode
}

export const parloHeading = "Answer more and spend less"

export const parloIntro = (
  <>
    We never charge per seat. Looking after every customer should not cost you a
    small fortune. <strong>Get 50% off your first year.</strong>
  </>
)

export const parloPlan: ParloPlan = {
  name: "Parlo plan",
  price: 84,
  period: "/Month",
  addOns: [
    { label: "Unlimited help articles", price: 42 },
    { label: "Unlimited voice lines", price: 84 },
    { label: "12+ team seats", price: 84 },
  ],
  cta: { label: "Start for free", href: "#start" },
  footnote:
    "*A conversation is each time your agent picks up a task. For example, it answers a call, a chat, or an email.",
}

export const parloFaqs: ParloFaq[] = [
  {
    question: "How are the add-ons billed?",
    answer:
      "Add-ons, such as unlimited help articles, unlimited voice lines and extra team seats (12+), are billed on top of your base monthly plan. Each one is charged per month, and you can switch it on or off whenever your needs change. That way your plan grows with your business and you only pay for what you actually use, with full control over every line of your bill.",
  },
  {
    question: "What is the help articles add-on?",
    answer:
      "The help articles add-on lets you feed your agent an unlimited number of documents and web pages about your business. The more it reads, the sharper and more personal its answers become. During the trial you can add a limited set of articles to see how it works. Once you upgrade, there is no cap on how much your front desk can learn about your products, hours and policies.",
  },
  {
    question: "How long does a plan last?",
    answer:
      "The trial is completely free and needs no credit card, so you can try Parlo without any risk. After the trial, plans are billed monthly and you can cancel whenever you like, with no long contract to sign. You stay in charge of your plan and can change it as your business grows.",
  },
  {
    question: "Is there a plan built for larger teams and enterprises?",
    answer:
      "Yes. Larger teams can keep their data on their own servers with our self hosted option, which gives you full control over where everything lives. We run our models on our own hardware, and we can also connect to the language models your company already uses. This setup is built for teams that need more customisation, tighter security and room to scale.",
  },
  {
    question: "How does Parlo keep my customer data safe and private?",
    answer:
      "Keeping your customer data safe comes first at Parlo. Everything is encrypted end to end, at rest and in transit. Your data is never sold or shared with outside providers, and we run our own model instances so it never leaves our control. You can rely on your conversations staying private and secure.",
  },
  {
    question: "Can I talk to a person about setting up Parlo?",
    answer:
      "Of course. Write to Maren, one of our founders, at maren@parlo.example. We are happy to help with any question about getting your front desk up and running.",
  },
]

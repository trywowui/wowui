import { DemoStage } from "./demo-stage"
import {
  MerivaneFooter,
  merivaneFooterColumns,
  merivaneFooterNewsletter,
  type MerivaneFooterProps,
} from "./merivane-footer"

type Props = Pick<MerivaneFooterProps, "ink" | "accent" | "paper"> & {
  brand?: string
  wordmark?: string
  tagline?: string
  legal?: string
  /** Stage only: shows or hides the newsletter form (the newsletter prop). */
  showNewsletter?: boolean
  /** Stage only: the subscribe button label. */
  buttonLabel?: string
  /** Stage only: the four column titles. */
  column1?: string
  column2?: string
  column3?: string
  column4?: string
}

export default function Customize({
  wordmark,
  showNewsletter = true,
  buttonLabel = merivaneFooterNewsletter.buttonLabel,
  column1,
  column2,
  column3,
  column4,
  ...props
}: Props) {
  const titles = [column1, column2, column3, column4]
  const columns = merivaneFooterColumns.map((column, index) => ({
    ...column,
    title: titles[index] || column.title,
  }))
  return (
    <DemoStage>
      <MerivaneFooter
        {...props}
        wordmark={wordmark || null}
        columns={columns}
        newsletter={showNewsletter && { buttonLabel }}
      />
    </DemoStage>
  )
}

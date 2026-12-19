import {
  DROPDOWN_OPTIONS,
  VoltDropdown,
  type VoltDropdownProps,
} from "./volt-dropdown"
import { STAGE } from "./demo"

type Props = Pick<
  VoltDropdownProps,
  "label" | "width" | "size" | "effects" | "sound" | "volume"
>

export default function Customize(props: Props) {
  return (
    <main className={STAGE}>
      <VoltDropdown
        options={DROPDOWN_OPTIONS}
        defaultValue="Documents"
        {...props}
      />
    </main>
  )
}

import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChartColumn,
  ChartLine,
  ChartNoAxesCombined,
  ChartPie,
  Check,
  ChevronDown,
  ChevronRight,
  CircleArrowDown,
  CircleArrowUp,
  CircleDollarSign,
  CircleHelp,
  Clock,
  Cloud,
  Coins,
  CreditCard,
  Database,
  Download,
  Ellipsis,
  EllipsisVertical,
  Eye,
  EyeOff,
  Gauge,
  Globe,
  House,
  Info,
  Lock,
  type LucideIcon,
  type LucideProps,
  Maximize2,
  Megaphone,
  Minus,
  Package,
  PiggyBank,
  Plus,
  RefreshCw,
  Rocket,
  Server,
  Settings,
  Share2,
  ShieldPlus,
  ShoppingBag,
  Slash,
  Sparkles,
  Store,
  Target,
  TrendingDown,
  TrendingUp,
  Truck,
  UserPlus,
  Users,
  Utensils,
  Wallet,
  X,
  Zap,
} from "lucide-react"

// Every icon the charts use, 16px with a 1.5px stroke in the text colour. Swap an import to change a glyph everywhere.
function chartIcon(Icon: LucideIcon) {
  function ChartIcon({ size = 16, strokeWidth = 1.5, ...props }: LucideProps) {
    return (
      <Icon
        size={size}
        strokeWidth={strokeWidth}
        aria-hidden
        data-slot="icon"
        {...props}
      />
    )
  }
  ChartIcon.displayName = Icon.displayName
  return ChartIcon
}

export type ChartIconProps = LucideProps
export type ChartIconComponent = ReturnType<typeof chartIcon>

// Controls
export const MoreIcon = chartIcon(Ellipsis)
export const MoreVerticalIcon = chartIcon(EllipsisVertical)
export const ChevronDownIcon = chartIcon(ChevronDown)
export const ChevronRightIcon = chartIcon(ChevronRight)
export const CheckIcon = chartIcon(Check)
export const CloseIcon = chartIcon(X)
export const PlusIcon = chartIcon(Plus)
export const MinusIcon = chartIcon(Minus)
export const RefreshIcon = chartIcon(RefreshCw)
export const ExpandIcon = chartIcon(Maximize2)
export const DownloadIcon = chartIcon(Download)
export const ShareIcon = chartIcon(Share2)
export const SettingsIcon = chartIcon(Settings)
export const EyeIcon = chartIcon(Eye)
export const EyeOffIcon = chartIcon(EyeOff)
export const InfoIcon = chartIcon(Info)
export const HelpIcon = chartIcon(CircleHelp)
export const ArrowUpRightIcon = chartIcon(ArrowUpRight)
export const SlashIcon = chartIcon(Slash)
export const CalendarIcon = chartIcon(CalendarDays)
export const ClockIcon = chartIcon(Clock)
export const LockIcon = chartIcon(Lock)

// Change and insight
export const UpCircleIcon = chartIcon(CircleArrowUp)
export const DownCircleIcon = chartIcon(CircleArrowDown)
export const TrendUpIcon = chartIcon(TrendingUp)
export const TrendDownIcon = chartIcon(TrendingDown)
export const InsightIcon = chartIcon(Sparkles)

/** A small filled triangle pointing up (a rise marker); `rotate-180` points it down. */
export function TriangleUpIcon({ size = 12, ...props }: ChartIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="currentColor"
      aria-hidden
      data-slot="icon"
      {...props}
    >
      <path d="M5.13 2.5a1 1 0 0 1 1.74 0l3.9 6.75A1 1 0 0 1 9.9 10.75H2.1a1 1 0 0 1-.87-1.5z" />
    </svg>
  )
}

export function TriangleDownIcon({ className, ...props }: ChartIconProps) {
  return (
    <TriangleUpIcon
      className={["rotate-180", className].filter(Boolean).join(" ")}
      {...props}
    />
  )
}

// Chart kinds
export const BarChartIcon = chartIcon(ChartColumn)
export const LineChartIcon = chartIcon(ChartLine)
export const ComboChartIcon = chartIcon(ChartNoAxesCombined)
export const PieIcon = chartIcon(ChartPie)
export const ActivityIcon = chartIcon(Activity)
export const GaugeIcon = chartIcon(Gauge)
export const TargetIcon = chartIcon(Target)

// Subjects, for titles, tiles and legends
export const WalletIcon = chartIcon(Wallet)
export const CardIcon = chartIcon(CreditCard)
export const CoinsIcon = chartIcon(Coins)
export const DollarIcon = chartIcon(CircleDollarSign)
export const SavingsIcon = chartIcon(PiggyBank)
export const BagIcon = chartIcon(ShoppingBag)
export const StoreIcon = chartIcon(Store)
export const PackageIcon = chartIcon(Package)
export const TruckIcon = chartIcon(Truck)
export const HomeIcon = chartIcon(House)
export const FoodIcon = chartIcon(Utensils)
export const GlobeIcon = chartIcon(Globe)
export const ShieldIcon = chartIcon(ShieldPlus)
export const UsersIcon = chartIcon(Users)
export const UserPlusIcon = chartIcon(UserPlus)
export const CloudIcon = chartIcon(Cloud)
export const ServerIcon = chartIcon(Server)
export const DatabaseIcon = chartIcon(Database)
export const MegaphoneIcon = chartIcon(Megaphone)
export const RocketIcon = chartIcon(Rocket)
export const ZapIcon = chartIcon(Zap)

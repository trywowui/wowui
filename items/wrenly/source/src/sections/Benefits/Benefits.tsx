import './Benefits.effects.css';
import { Container } from '@/components/ui/Container';
import { SectionHead } from '@/components/ui/SectionHead';
import { BenefitCard } from './components/BenefitCard';
import {
  BarChart,
  CheckGrid,
  ConnectedSystems,
  Dashboard,
  PersonalAnswers,
} from './components/visuals';
import {
  connectedApps,
  consistencyBars,
  costBars,
  dashboardSources,
  inHouseSystem,
  renewalKpis,
  roleAnswers,
} from './benefits.data';

const title = (
  <>
    <span className="whitespace-nowrap">Quick to launch.</span>{' '}
    <span className="whitespace-nowrap">Right on every run.</span>{' '}
    <span className="whitespace-nowrap">Lean to operate.</span>
  </>
);

export function Benefits() {
  return (
    <section className="py-28 max-[760px]:py-[72px]" id="why">
      <Container>
        <SectionHead
          className="rv"
          title={title}
          sub="Each reply is shaped to the person asking, and it reaches tools no other agent can touch."
        />
        <div className="grid grid-cols-3 gap-4 max-[1080px]:grid-cols-2 max-[760px]:grid-cols-1">
          <BenefitCard
            tone="gold"
            icon={<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z" />}
            label="Rapid rollout"
            title="Workflows shipped in hours, not quarters."
            body="Wrenly Loom writes each branch of a process for you, so your team automates hundreds of flows, not a few."
          >
            <CheckGrid />
          </BenefitCard>
          <BenefitCard
            tone="lilac"
            delay=".06s"
            icon={
              <>
                <circle cx="12" cy="12" r="8.5" />
                <circle cx="12" cy="12" r="4.5" />
                <circle cx="12" cy="12" r="1" />
              </>
            }
            label="Same every run"
            title="Identical output on every pass."
            body="Fixed steps run as code, never a guess. AI only takes the steps that need judgment."
          >
            <BarChart
              caption="Tasks with matching output across 10 runs"
              bars={consistencyBars}
              source="See the method"
            />
          </BenefitCard>
          <BenefitCard
            tone="sky"
            delay=".12s"
            icon={
              <>
                <circle cx="9" cy="8.5" r="3.2" />
                <path d="M3 19.5c.9-3.2 3.3-5 6-5s5.1 1.8 6 5" />
                <path d="M15.5 5.6a3.2 3.2 0 0 1 0 6M17.5 14.8c1.7.6 3 2.2 3.5 4.7" />
              </>
            }
            label="Context aware"
            title="Replies shaped to the person asking."
            body="Wrenly reads each person's role, plan and location, so an owner and a guest both get an answer that fits."
          >
            <PersonalAnswers question="How do I add a new teammate?" answers={roleAnswers} />
          </BenefitCard>
          <BenefitCard
            tone="mint"
            icon={<path d="M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21" />}
            label="In-house systems"
            title="Plugs into tools no other agent can reach."
            body="No API and no manual? Wrenly builds the connector while it builds the flow."
          >
            <ConnectedSystems apps={connectedApps} custom={inHouseSystem} />
          </BenefitCard>
          <BenefitCard
            tone="sand"
            delay=".06s"
            icon={<path d="M4 20V11M10 20V5M16 20v-6M21 20H3" />}
            label="Joined-up reporting"
            title="Reports that pull from every tool."
            body="Say what you want to see and get a live board across your CRM, helpdesk and payments, with no data team needed."
          >
            <Dashboard title="Renewal forecast" sources={dashboardSources} kpis={renewalKpis} />
          </BenefitCard>
          <BenefitCard
            tone="peach"
            delay=".12s"
            icon={
              <>
                <circle cx="12" cy="12" r="8.5" />
                <path d="M14.8 9.2c-.5-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 2.9 5.8 1.5 5.8 4.3 0 1.3-1.3 2.1-3 2.1-1.3 0-2.5-.6-3-1.6M12 6v1.8M12 16.3V18" />
              </>
            }
            label="Lower run cost"
            title="No model spend on repeat steps."
            body="Code handles the routine work, so you stop paying a model to make the same call over and over."
          >
            <BarChart
              caption="First-year cost of a single refund flow"
              bars={costBars}
              source="77% lower cost. See the method"
            />
          </BenefitCard>
        </div>
      </Container>
    </section>
  );
}

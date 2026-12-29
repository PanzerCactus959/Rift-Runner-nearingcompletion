import { ChevronDown } from 'lucide-react'
import { Page, PageHeader } from '@/components/ui/Primitives'

const FAQ = [
  ['What is Rift Runners?', 'A top-down dark fantasy extraction RPG. You enter a Rift, fight monsters, collect loot and choose when to extract.'],
  ['What happens if I die?', 'You lose everything in your Field Inventory, including any healing draughts you brought. Equipped gear, your Hunter and the Secure Inventory are safe. XP you earned is kept.'],
  ['Which Hunters can I play?', 'Warrior only for now. Assassin, Mage, Ranger and Guardian are defined but not yet playable.'],
  ['Do I need a wallet or an NFT?', 'No. The prototype runs without a wallet, an NFT or any tokens. Connecting a wallet is optional and read-only.'],
  ['Is there a presale or a token?', 'No. Nothing is for sale, no contract is deployed, and the game never requests USDC or sends a transaction.'],
  ['Where is my progress saved?', 'In this browser, on this device, using local storage. Clearing site data or using the reset tool in Inventory removes it.'],
  ['What are the controls?', 'WASD to move, click or Space to attack, Shift to dash (you cannot be hit while dashing), Q to drink a healing draught, and hold E for 3 seconds inside the portal to extract. A keyboard and mouse are needed.'],
  ['Why does the Rift get harder?', 'Instability rises over time. Monsters spawn faster and hit harder, and at full instability every monster hunts you.'],
  ['Which blockchain is planned?', 'Arc, Circle’s USDC-native network. Only interfaces exist today. Testnet comes first, and a mainnet launch needs an independent audit.'],
]

export default function FaqPage() {
  return (
    <Page>
      <PageHeader eyebrow="FAQ" title="Questions, answered plainly" />
      <div className="max-w-3xl space-y-2">
        {FAQ.map(([q, a]) => (
          <details key={q} className="panel group px-5 py-1">
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 font-display text-sm font-semibold uppercase tracking-[0.06em] marker:hidden [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown size={16} className="shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="pb-4 pr-8 text-sm leading-relaxed text-mist">{a}</p>
          </details>
        ))}
      </div>
    </Page>
  )
}

import type { Step } from '@/lib/ui'

/** How far a booking has got, as dots on a string. */
export function Progress({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid grid-cols-4 py-1 text-center text-xs">
      {steps.map((step, i) => (
        <li key={step.name} aria-current={step.state === 'now' ? 'step' : undefined} className="relative flex flex-col items-center gap-1">
          {i > 0 && <span className={`absolute top-3 right-1/2 h-0.5 w-full ${step.state === 'todo' ? 'bg-line' : 'bg-rani'}`} />}
          <span className={`relative z-10 flex size-6 items-center justify-center rounded-full border-2 font-bold ${
            step.state === 'done' ? 'border-rani bg-rani text-white' : step.state === 'now' ? 'pulse border-rani bg-white text-rani' : 'border-line bg-white text-muted'}`}>
            {step.state === 'done' ? '✓' : i + 1}
          </span>
          <span className={step.state === 'todo' ? 'text-muted' : 'font-semibold'}>{step.name}</span>
        </li>
      ))}
    </ol>
  )
}

/** The owner's life blueprint, as reading sections. This file is public: "My why" stays on the phone, with the daily texts. */
export interface Chapter { id: string; group: string; title: string; detail: string; body: string; links?: { to: string; title: string }[] }

export const CHAPTERS: Chapter[] = [
  { id: 'core', group: 'Mindset', title: 'Core mindset', detail: 'Think differently, think abundance', body: `
## Think differently
- Do the opposite of the masses: develop your mindset
- Limit liabilities, buy assets: be in the top 1%
- Drop the employee mindset, shift to **abundance mindset** (think like an entrepreneur)
- Observe the masses and do the opposite
- Compete constantly: always stay ahead
## Abundance mindset
- Set ambitious goals
- Work hard: **no excuses, only ACTION**
- Invest in yourself
- Start NOW
- Application = Results
- Decisions = Actions
- Cumulative effect = Success
> To reach extreme goals, you have to be extreme.` },
  { id: 'no-excuses', group: 'Mindset', title: 'No excuses, action only', detail: 'When it gets hard', body: `
> When it gets hard, it means you’re moving forward.
- There are no problems, only solutions: you must be **obsessed**
- A problem = a challenge (ask yourself why it’s there)
- I don’t care about the opinions of people who have no goals, no plan for their life
- When you succeed, it bothers them: they want your spot
> Rise from the ashes.` },
  { id: 'dominate', group: 'Mindset', title: 'How to dominate life', detail: 'Four rules, and what they cost', body: `
1. **Start NOW**: tomorrow never comes
2. **Invest in yourself**: the poor have a big TV, the rich have a big library
3. **Be better than yesterday**: always, even on bad days
4. **Be aware of the world around you**: elevate your thinking
> The world moves fast. Take action.
- Application = Results
- No stagnation
- Consuming information without acting = **mental masturbation**
- No perfectionism: experience beats theory
- Find the price to pay for what you want, and pay it
- No parties, eating junk to later eat caviar
- We regret the things we **didn’t** do
- Make decisions by thinking of your future self through your alter ego
- 90% of people never finish a book: **have a long-term vision**`, links: [{ to: 'rituals', title: 'Open your alter ego' }] },
  { id: 'vba', group: 'Mindset', title: 'The VBA loop', detail: 'Visualize, believe, accomplish', body: `
## Visualize
Picture where you want to be every evening before sleep. The brain doesn’t distinguish between what’s real and what’s imagined.
> Seeing it = reaching it.
## Believe
If you think you can, you’ll try. With firm conviction, you never get discouraged.
## Accomplish
Put in the actions to achieve what you visualized and believed.` },
  { id: 'mantras', group: 'Mindset', title: 'Mindset mantras', detail: 'Save these. Read them. Live them.', body: `
> Get rich or die trying.
- Reach the high level
- Prove them wrong
- Me, myself and I
- More joy, love, freedom, gratitude, abundance, generosity, improvement, discipline
> Motivation < Discipline
- The process is more important than the result: focus on the process, the result will follow
- Work 80h/week to live the life others dream of
- **Be self-made**: pain = change
- The average CEO reads 60 books per year
> Am I better today than yesterday? One > Zero.
- **The art of stealing**: don’t plagiarize, steal like an artist. Get inspired, improve, remodel, learn from brands and people who already tested the path
- **The 10X Rule**, Grant Cardone
- Weekends are for acting: kill it while they sleep, rest and play
- Act → Learn → Adjust
- **End mediocrity and procrastination**
- No instant gratification
- To master something: **10,000 hours**` },
  { id: 'five-years', group: 'Mindset', title: 'The 5-year question', detail: 'If I keep going like this?', body: `
> What will happen in 5 years if I keep going like this?
**→ Take action.**
- I want to change my environment: travel, great hotels, freedom, top 1%, forge an extraordinary path
- Everyone lives the same life: **not me**
- Define who I am: always become the best version of myself, an upgraded version
- If I want to make €100,000 → **aim for €1,000,000**
- Live in a way most people wouldn’t even think to live, to earn the dream life
- When you love what you do, **every day is a vacation**
> Cumulative effect = success. One > Zero.` },
  { id: 'habits', group: 'Action', title: 'Key habits', detail: 'Five things to obsess over', body: `
- **Obsess over strength**: train your body
- **Fix your gut**: optimize your nutrition
- **Learn by yourself**: self-education
- **Spend time in nature**
- **Train yourself to persuade**: master sales and communication` },
  { id: 'daily-action', group: 'Action', title: 'Daily action framework', detail: 'Decide, do, write 3 tasks', body: `
1. Make a decision
2. Do everything to reach your goal
3. **Write 3 tasks per day** to get results
> Turn off your brain, reprogram it.`, links: [{ to: 'daily', title: 'Write today’s three' }] },
  { id: 'productivity', group: 'Action', title: 'Productivity system', detail: 'Frog, 5-second rule, Pomodoro', body: `
## The 3 core methods
1. **Eat the frog**: do the hardest tasks first thing in the morning
2. **Time everything**: be aware of time, eliminate distractions
3. **Habits and routines**: your life is the sum of your habits
## Procrastination kill-switch
The brain seeks pleasure and avoids pain → self-sabotage.
The moment you catch yourself doing something you don’t want to do → **stop, breathe, do what you must** (use procrastination triggers as rewards instead).
## The 5-second rule
> 5-4-3-2-1
Count, and act before your brain can negotiate.
## Pomodoro (deep work)
Focused work + reward = efficiency.`, links: [{ to: 'focus', title: 'Start a focus block' }] },
  { id: 'assets', group: 'Money', title: 'Assets vs liabilities', detail: 'What to own, and how to keep it', body: `
## What are assets?
Everything that generates income, gains value, and has an easy outlet:
- Businesses that don’t require my presence and are managed by others
- Stocks
- Bonds
- Income-generating real estate
- Debt instruments
- Anything of value that generates revenue and appreciates
## Asset strategy
- Keep your day job and focus on building your asset column: make it solid
- Only collect assets you love, otherwise you won’t take care of them
> $1 comes in → never let it leave.` },
  { id: 'nutrition', group: 'Energy', title: 'Nutrition and energy', detail: 'You are what you eat', body: `
## The core principle
> Food = Energy. You are what you eat.
Categorize food into **2 groups**:
- Food that drains you: avoid
- Food that fuels you: prioritize
## What to avoid
- Sugar and processed carbs: worst thing for your brain, more addictive than cocaine, zero positive effects
- Industrial and processed food
- Overeating (causes fatigue), no microwave
## Optimal brain nutrition
- **Target: ≤ 25g of carbs/day** (= the carbs in one banana)
- Prioritize: **eggs, meat, vegetables, fruits**` },
  { id: 'breathwork', group: 'Energy', title: 'Breathwork', detail: 'Two breathing techniques', body: `
## Wim Hof method
Boost energy and resilience.
## Box breathing
4s inhale / 4s hold / 4s exhale / 4s hold → calm focus.`, links: [{ to: 'rituals/box', title: 'Start box breathing' }, { to: 'rituals/wimhof', title: 'Open Wim Hof breathing' }] },
  { id: 'nootropics', group: 'Energy', title: 'Natural nootropics', detail: 'Baroque music, walks in nature', body: `
## Baroque classical music
- Increases **alpha brainwaves**
- Boosts mental clarity during work
- Learn while listening → you’ll remember far more afterward
- Your brain is in its **optimal state for learning**
> Use this music while working.
## Walking in nature
Go for walks in natural spaces to find ideas and get inspired.` },
];

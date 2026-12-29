// Stray quotes that must not hide the 8 important classes below, and code that must not count.
export const esc = (s: string) => s.replace(/"/g, '&quot;')
export const Regex = () => <i className="!mt-0 hidden! p-2!" />
export const Inch = () => <div><p>5" pipe</p><i className="!mt-0 p-2!" /></div>
export const Apostrophe = () => <><p>Don't stop</p>; <i className='!mt-0' /></>
export const Nested = ({ on }: { on: boolean }) => <i className={`flex ${on ? `!mt-0` : ''}`} />
export const Lines = () => (
  <i
    className="p-4
      flex!"
  />
)
export const Code = ({ hidden, ref }: { hidden: boolean; ref: { current?: Element } }) => (!hidden && ref.current!.id) || !hidden

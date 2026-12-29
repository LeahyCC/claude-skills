# Timing, Audio Control, and Authentication

WCAG Success Criteria: 1.4.2 (Audio Control), 2.1.4 (Character Key Shortcuts), 2.2.1 (Timing Adjustable), 3.3.4 (Error Prevention), 3.3.7 (Redundant Entry) [NEW 2.2], 3.3.8 (Accessible Authentication) [NEW 2.2]

## Contents

- [Audio Control (1.4.2)](#audio-control-142)
- [Character Key Shortcuts (2.1.4)](#character-key-shortcuts-214)
- [Timing Adjustable (2.2.1)](#timing-adjustable-221)
- [Error Prevention — Legal, Financial, Data (3.3.4)](#error-prevention--legal-financial-data-334)
- [Redundant Entry (3.3.7) [NEW in WCAG 2.2]](#redundant-entry-337-new-in-wcag-22)
- [Accessible Authentication (3.3.8) [NEW in WCAG 2.2]](#accessible-authentication-338-new-in-wcag-22)

## Audio Control (1.4.2)

Audio that auto-plays for more than 3 seconds must have a mechanism to pause, stop, or control volume independently of system volume:

```tsx
// PASS — auto-playing audio with controls
<div>
  <video autoPlay muted playsInline>
    <source src="/hero-video.mp4" type="video/mp4" />
  </video>
  <button onClick={toggleMute} aria-label={isMuted ? "Unmute video" : "Mute video"}>
    {isMuted ? <VolumeX /> : <Volume2 />}
  </button>
</div>

// PASS for 1.4.2: muted, so there is no audio to control. A loop still needs a pause button (2.2.2)
<video autoPlay muted loop playsInline>
  <source src="/bg-video.mp4" type="video/mp4" />
</video>

// FAIL — auto-playing audio with no controls
<audio autoPlay src="/background-music.mp3" />

// PASS — audio with controls visible
<audio controls src="/podcast.mp3" />
```

### Rules

- Best practice: **never auto-play audio** — let users opt in
- If auto-playing: start **muted** with visible unmute control
- Put audio controls **near the top of the page** (technique G170, users need to find them quickly)
- Controls must be keyboard accessible
- A volume control counts only if it is independent of system volume. Pause or stop also meets the rule

## Character Key Shortcuts (2.1.4)

If the app uses single-character keyboard shortcuts (letters, numbers, punctuation), users must be able to:

```tsx
// Option 1: Turn them off
// Option 2: Remap them to include a modifier key (Ctrl/Alt/Cmd)
// Option 3: Only active when the relevant component has focus

// FAIL — global single-key shortcut with no way to disable
document.addEventListener('keydown', (e) => {
  if (e.key === 's') search()      // 's' alone triggers search everywhere
  if (e.key === 'n') newListing()  // 'n' alone triggers new listing
})

// PASS — shortcuts use modifier keys
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'k') {
    e.preventDefault() // Stop the browser's own Ctrl+K
    search()
  }
  // Not Ctrl+N, Ctrl+T, or Ctrl+W. Chrome keeps those, so the page cannot take them over
})

// PASS — shortcut only active when component has focus
<div
  tabIndex={0}
  onKeyDown={(e) => {
    if (e.key === 'p') previousSlide()
    if (e.key === 'n') nextSlide()
  }}
>
  <Carousel />
</div>

// PASS — shortcuts can be disabled in settings
function useKeyboardShortcuts() {
  const { shortcutsEnabled } = useSettings()

  useEffect(() => {
    if (!shortcutsEnabled) return

    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && !isTyping()) {
        e.preventDefault()
        focusSearch()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [shortcutsEnabled])
}
```

### Why

- Speech recognition software converts spoken words to keystrokes
- Saying "search" might type "s-e-a-r-c-h", triggering 6 different shortcuts
- Users with motor disabilities may accidentally press keys

## Timing Adjustable (2.2.1)

Time limits must be adjustable by the user:

```tsx
// Session timeout — warn and allow extension
function SessionTimeout() {
  const [showWarning, setShowWarning] = useState(false)

  // Depends on showWarning, so extending the session arms the next warning
  useEffect(() => {
    if (showWarning) return
    // Show warning 2 minutes before timeout. 2.2.1 needs at least 20 seconds.
    const warningTimer = setTimeout(() => {
      setShowWarning(true)
    }, SESSION_DURATION - 120_000)

    return () => clearTimeout(warningTimer)
  }, [showWarning])

  const extendSession = async () => {
    await refreshSession()
    setShowWarning(false)
  }

  if (!showWarning) return null

  return (
    <div role="alertdialog" aria-label="Session timeout warning">
      <p>Your session will expire in 2 minutes.</p>
      <button onClick={extendSession}>Extend session</button>
      <button onClick={logout}>Log out</button>
    </div>
  )
}

// Auto-updating content (news feed, dashboard) — provide pause
<div>
  <div className="flex items-center justify-between">
    <h2>Live Updates</h2>
    <button onClick={() => setPaused(!paused)}>
      {paused ? 'Resume updates' : 'Pause updates'}
    </button>
  </div>
  <div aria-live={paused ? 'off' : 'polite'}>
    {updates.map(update => <Update key={update.id} {...update} />)}
  </div>
</div>
```

### Rules

Users must be able to do at least one of:
1. **Turn off** the time limit before encountering it
2. **Adjust** the time limit (at least 10x the default)
3. **Extend** the time limit (warned at least 20 seconds before, simple action to extend, allowed to extend at least 10 times)

### Exceptions

- **Real-time events** (auctions, live events): a required part of the event, with no alternative
- **Essential**: extending the limit would invalidate the activity
- **20-hour limit** — time limits over 20 hours are exempt

There is no security exception in 2.2.1. A session timeout still needs one of the three options above. Preserving the user's data after re-authentication is 2.2.5 (AAA), but it is a good habit.

## Error Prevention — Legal, Financial, Data (3.3.4)

For pages that cause legal commitments or financial transactions, change or delete the user's stored data, or submit test answers:

```tsx
// Reversible — allow undo
<div role="status" aria-live="polite">
  <p>Listing deleted.</p>
  <button onClick={undoDelete}>Undo</button>
</div>

// Confirmed: review and correct before submit
function CheckoutConfirmation({ order }) {
  return (
    <div>
      <h2>Review Your Order</h2>
      <dl>
        <dt>Vehicle</dt>
        <dd>{order.vehicle}</dd>
        <dt>Total</dt>
        <dd>{formatCurrency(order.total)}</dd>
      </dl>
      <button onClick={() => setStep('edit')}>Edit order</button>
      <button onClick={submitOrder}>Confirm and pay</button>
    </div>
  )
}

// Confirmed: require explicit confirmation for destructive actions.
// Base UI's AlertDialogAction doesn't close the dialog, so onClick does it.
<AlertDialog open={open} onOpenChange={setOpen}>
  <AlertDialogTrigger asChild>
    <Button variant="destructive">Delete account</Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
      <AlertDialogDescription>
        This action cannot be undone. This will permanently delete your
        account and remove all your listings.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction onClick={() => { deleteAccount(); setOpen(false) }}>
        Yes, delete my account
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

### Requirements

At least one of:
1. **Reversible** — submission can be undone
2. **Checked** — data is validated and user can correct errors
3. **Confirmed** — user can review and confirm before final submission

## Redundant Entry (3.3.7) [NEW in WCAG 2.2]

Don't make users re-enter information they've already provided in the same process:

```tsx
// FAIL — asking for shipping address again for billing
// Step 1: Enter shipping address
// Step 2: Enter billing address (same fields, no auto-fill from step 1)

// PASS — offer to copy from previous step
<label className="flex items-center gap-2">
  <input
    type="checkbox"
    checked={sameAsShipping}
    onChange={(e) => {
      setSameAsShipping(e.target.checked)
      if (e.target.checked) setBillingAddress(shippingAddress)
    }}
  />
  Billing address is the same as shipping address
</label>

// PASS — auto-populate from earlier in the process
<input
  type="email"
  value={email}              // Pre-filled from account creation step
  onChange={handleChange}
  aria-label="Email address"
/>

// PASS — allow selection from previously entered data
<select aria-label="Select address">
  <option value="">Enter new address</option>
  {savedAddresses.map(addr => (
    <option key={addr.id} value={addr.id}>{addr.label}</option>
  ))}
</select>
```

### Rules

- If information was entered in a previous step, auto-populate it
- If the same information is needed again, offer to reuse it (checkbox, dropdown)
- Users can still modify auto-populated values
- Exceptions: re-entering is essential (a memory game), needed for security (password confirmation), or the earlier information is no longer valid

## Accessible Authentication (3.3.8) [NEW in WCAG 2.2]

Authentication must not rely on cognitive function tests:

```tsx
// PASS — standard password field (allows paste + password managers)
<label htmlFor="password">Password</label>
<input
  id="password"
  type="password"
  autoComplete="current-password"    // Enables password manager autofill
  // Do NOT set: onPaste={(e) => e.preventDefault()}  ← this FAILS 3.3.8
/>

// PASS — magic link / email code
<p>We sent a code to your email.</p>
<label htmlFor="code">Code</label>
<input
  id="code"
  type="text"
  autoComplete="one-time-code"     // Enables SMS/email code autofill
  inputMode="numeric"
  pattern="[0-9]*"
/>

// PASS — OAuth / SSO (no cognitive test)
<button onClick={() => signIn('google')}>Sign in with Google</button>

// PASS — passkey / biometric
<button onClick={authenticateWithPasskey}>Sign in with passkey</button>

// FAIL: transcribing distorted characters, with or without an audio version.
// Hearing the characters and typing them is still a cognitive function test.
<img src="/captcha.png" alt="Type the characters you see" />
<input type="text" />
<button onClick={playAudioCaptcha}>Listen to audio CAPTCHA</button>

// PASS: a login path that has no cognitive test at all
<div>
  <button onClick={authenticateWithPasskey}>Sign in with passkey</button>
  <p>Or sign in with a password and a CAPTCHA.</p>
</div>

// FAIL — blocking paste on password fields
<input
  type="password"
  onPaste={(e) => e.preventDefault()}    // VIOLATES 3.3.8
/>

// FAIL — custom keyboard that prevents password manager
// FAIL — requiring users to transcribe characters from an image
// FAIL: asking users to type a memorized answer (security question, text-based personal content)
```

### What Counts as a Cognitive Function Test

| Test Type | Status | Why |
|-----------|--------|-----|
| Password (with paste allowed) | PASS | Password managers handle the cognitive load |
| Password (paste blocked) | FAIL | Forces memorization |
| Visual CAPTCHA (only) | FAIL | Requires transcription |
| Visual or audio CAPTCHA to transcribe | FAIL | Audio does not count as the alternative if the user must transcribe it |
| Visual CAPTCHA, plus a separate login path with no cognitive test | PASS | Alternative provided |
| Object recognition CAPTCHA | PASS | Object recognition exception |
| SMS/email code (with autofill) | PASS | Copy-paste, autofill available |
| Passkey / biometric | PASS | No cognitive test |
| OAuth / SSO | PASS | Delegated authentication |
| "Select the photo you uploaded" | PASS at AA (fails 3.3.9, AAA) | Personal content exception: identifying non-text content the user provided |
| Security questions, text-based personal content | FAIL | Requires recall and transcription |
| Puzzle CAPTCHA (drag piece) | FAIL | Solving a puzzle is a cognitive function test, so it needs a login path without one. It also needs a non-drag alternative (2.5.7) |

### Rules

1. **Never block paste** on password or code input fields
2. **Support password managers** via proper `autoComplete` attributes
3. **Provide an alternative path** with no cognitive test (passkey, email link, SSO). An audio CAPTCHA that still has to be typed does not count
4. **Prefer authentication methods** that don't require cognitive tests (OAuth, passkeys, magic links)
5. **If re-authentication is required**: preserve the user's data and restore their session after

/*
 * Original line icons for Pollenz, drawn on a 24 x 24 grid with round strokes in currentColor.
 * All are decorative (aria-hidden); the text next to them carries the meaning.
 */

function Icon({ children, className = 'h-6 w-6', strokeWidth = 2 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

export function PeopleIcon(props) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5c.6-3.3 3-5.3 6-5.3s5.4 2 6 5.3" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16.2 14.3c2.5-.3 4.4 1.4 4.8 4.4" />
    </Icon>
  )
}

export function PersonIcon(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.7-3.7 3.4-6 7-6s6.3 2.3 7 6" />
    </Icon>
  )
}

export function BagIcon(props) {
  return (
    <Icon {...props}>
      <path d="M5 8h14l-1.2 12H6.2z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </Icon>
  )
}

export function LockIcon(props) {
  return (
    <Icon {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 14.5v2.5" />
    </Icon>
  )
}

export function RupeeIcon(props) {
  return (
    <Icon {...props}>
      <path d="M7 4.5h10" />
      <path d="M7 9h10" />
      <path d="M7 4.5h3.5a4.5 4.5 0 0 1 0 9H7l7.5 6.5" />
    </Icon>
  )
}

export function MilkIcon(props) {
  return (
    <Icon {...props}>
      <path d="M9 3h6v3l2.5 3.5V21h-11V9.5L9 6z" />
      <path d="M6.5 13h11" />
    </Icon>
  )
}

export function BiscuitIcon(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 9h.01M14.5 8.5h.01M12 12.5h.01M8.5 15h.01M15.5 15h.01" strokeWidth="2.6" />
    </Icon>
  )
}

export function FruitIcon(props) {
  return (
    <Icon {...props}>
      <path d="M12 7.5c-1.6-1.2-5.5-1.4-6.5 2.3-.9 3.4 1.3 9.7 4.3 10.2 1 .2 1.5-.4 2.2-.4s1.2.6 2.2.4c3-.5 5.2-6.8 4.3-10.2-1-3.7-4.9-3.5-6.5-2.3z" />
      <path d="M12 7.5c0-2 .8-3.3 2.5-4" />
    </Icon>
  )
}

export function ReceiptIcon(props) {
  return (
    <Icon {...props}>
      <path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Icon>
  )
}

export function ScooterIcon(props) {
  return (
    <Icon {...props}>
      <circle cx="6" cy="17" r="2.5" />
      <circle cx="18" cy="17" r="2.5" />
      <path d="M8.5 17h6l2-7h-3" />
      <path d="M16.5 10 15 5h-2" />
      <rect x="3.5" y="8" width="6" height="5" rx="1" />
    </Icon>
  )
}

export function TickIcon(props) {
  return (
    <Icon {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  )
}

export function BoltIcon(props) {
  return (
    <Icon {...props}>
      <path d="M13 3 5 13.5h6L10 21l8-10.5h-6z" />
    </Icon>
  )
}

export function SplitIcon(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5V12l7.4 4.2M12 12l-7.4 4.2" />
    </Icon>
  )
}

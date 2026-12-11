import React from 'react';

function Icon({ children, className = 'w-4 h-4', size, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={className}
      {...(size ? { width: size, height: size } : {})}
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function Play(props) {
  return (
    <Icon {...props}>
      <polygon points="7 4 20 12 7 20 7 4" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function Pause(props) {
  return (
    <Icon {...props}>
      <rect x="6" y="4" width="4" height="16" fill="currentColor" stroke="none" />
      <rect x="14" y="4" width="4" height="16" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function RotateCcw(props) {
  return (
    <Icon {...props}>
      <path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5" />
      <polyline points="4 4 4 8.5 8.5 8.5" />
    </Icon>
  );
}

export function FlipVertical2(props) {
  return (
    <Icon {...props}>
      <line x1="3" y1="12" x2="21" y2="12" />
      <polyline points="8 8 12 4 16 8" />
      <line x1="12" y1="4" x2="12" y2="9.5" />
      <polyline points="8 16 12 20 16 16" />
      <line x1="12" y1="20" x2="12" y2="14.5" />
    </Icon>
  );
}

export function Volume2(props) {
  return (
    <Icon {...props}>
      <polygon points="4 9 9 9 14 4.5 14 19.5 9 15 4 15 4 9" />
      <path d="M17.5 8.5a5 5 0 0 1 0 7" />
      <path d="M20 6a8.5 8.5 0 0 1 0 12" />
    </Icon>
  );
}

export function VolumeX(props) {
  return (
    <Icon {...props}>
      <polygon points="4 9 9 9 14 4.5 14 19.5 9 15 4 15 4 9" />
      <line x1="17.5" y1="9.5" x2="21.5" y2="14.5" />
      <line x1="21.5" y1="9.5" x2="17.5" y2="14.5" />
    </Icon>
  );
}

export function Settings(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" />
      <circle cx="12" cy="12" r="7" />
    </Icon>
  );
}

export function X(props) {
  return (
    <Icon {...props}>
      <line x1="5" y1="5" x2="19" y2="19" />
      <line x1="19" y1="5" x2="5" y2="19" />
    </Icon>
  );
}

export function ChevronLeft(props) {
  return (
    <Icon {...props}>
      <polyline points="15 5 8 12 15 19" />
    </Icon>
  );
}

export function ChevronRight(props) {
  return (
    <Icon {...props}>
      <polyline points="9 5 16 12 9 19" />
    </Icon>
  );
}

export function ChevronsLeft(props) {
  return (
    <Icon {...props}>
      <polyline points="12 5 5 12 12 19" />
      <polyline points="18 5 11 12 18 19" />
    </Icon>
  );
}

export function ChevronsRight(props) {
  return (
    <Icon {...props}>
      <polyline points="6 5 13 12 6 19" />
      <polyline points="12 5 19 12 12 19" />
    </Icon>
  );
}

export function ChevronDown(props) {
  return (
    <Icon {...props}>
      <polyline points="5 9 12 16 19 9" />
    </Icon>
  );
}

export function Flag(props) {
  return (
    <Icon {...props}>
      <line x1="5" y1="3" x2="5" y2="21" />
      <polygon points="5 4 19 4 16 8.5 19 13 5 13" />
    </Icon>
  );
}

export function Handshake(props) {
  return (
    <Icon {...props}>
      <path d="M3 10l4-4 5 4 5-4 4 4-4 7-5 3-5-3-4-7Z" />
      <line x1="9" y1="13" x2="15" y2="13" />
    </Icon>
  );
}

export function Undo2(props) {
  return (
    <Icon {...props}>
      <polyline points="8 6 4 10 8 14" />
      <path d="M4 10h11a5 5 0 0 1 0 10h-3" />
    </Icon>
  );
}

export function Share2(props) {
  return (
    <Icon {...props}>
      <rect x="15" y="3" width="5" height="5" />
      <rect x="4" y="9.5" width="5" height="5" />
      <rect x="15" y="16" width="5" height="5" />
      <line x1="9" y1="11" x2="15" y2="6.5" />
      <line x1="9" y1="13" x2="15" y2="17.5" />
    </Icon>
  );
}

export function Download(props) {
  return (
    <Icon {...props}>
      <line x1="12" y1="3" x2="12" y2="15" />
      <polyline points="7 10 12 15 17 10" />
      <polyline points="4 16 4 20 20 20 20 16" />
    </Icon>
  );
}

export function Copy(props) {
  return (
    <Icon {...props}>
      <rect x="8" y="8" width="12" height="12" />
      <polyline points="16 8 16 4 4 4 4 16 8 16" />
    </Icon>
  );
}

export function Check(props) {
  return (
    <Icon {...props}>
      <polyline points="4.5 12.5 9.5 17.5 19.5 6.5" />
    </Icon>
  );
}

export function Maximize2(props) {
  return (
    <Icon {...props}>
      <polyline points="14 4 20 4 20 10" />
      <polyline points="10 20 4 20 4 14" />
      <line x1="20" y1="4" x2="13.5" y2="10.5" />
      <line x1="4" y1="20" x2="10.5" y2="13.5" />
    </Icon>
  );
}

export function Minimize2(props) {
  return (
    <Icon {...props}>
      <polyline points="4 14 10 14 10 20" />
      <polyline points="20 10 14 10 14 4" />
      <line x1="14" y1="10" x2="20" y2="4" />
      <line x1="4" y1="20" x2="10" y2="14" />
    </Icon>
  );
}

export function Search(props) {
  return (
    <Icon {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <line x1="15.5" y1="15.5" x2="20.5" y2="20.5" />
    </Icon>
  );
}

export function Target(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <rect x="11" y="11" width="2" height="2" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function Flame(props) {
  return (
    <Icon {...props}>
      <path d="M12 3l4.5 6.5L19 14a7 7 0 1 1-14 0l2.5-4.5L12 3Z" />
      <path d="M12 11.5l2 3.5a2 2 0 1 1-4 0l2-3.5Z" />
    </Icon>
  );
}

export function BookOpen(props) {
  return (
    <Icon {...props}>
      <path d="M3 5h6.5a2.5 2.5 0 0 1 2.5 2.5V20a2 2 0 0 0-2-2H3V5Z" />
      <path d="M21 5h-6.5A2.5 2.5 0 0 0 12 7.5V20a2 2 0 0 1 2-2h7V5Z" />
    </Icon>
  );
}

export function Edit3(props) {
  return (
    <Icon {...props}>
      <polygon points="15 4 20 9 9 20 4 20 4 15 15 4" />
      <line x1="12.5" y1="6.5" x2="17.5" y2="11.5" />
    </Icon>
  );
}

export function Trash2(props) {
  return (
    <Icon {...props}>
      <line x1="4" y1="6" x2="20" y2="6" />
      <polyline points="9 6 9 3.5 15 3.5 15 6" />
      <polygon points="6 6 18 6 17 20 7 20 6 6" />
      <line x1="10" y1="10" x2="10" y2="16" />
      <line x1="14" y1="10" x2="14" y2="16" />
    </Icon>
  );
}

export function History(props) {
  return (
    <Icon {...props}>
      <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5" />
      <polyline points="4 4 4 8.5 8.5 8.5" />
      <polyline points="12 7.5 12 12 15 14" />
    </Icon>
  );
}

export function Award(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="9" r="5.5" />
      <polyline points="8.5 13.5 7 21 12 18.5 17 21 15.5 13.5" />
    </Icon>
  );
}

export function HelpCircle(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.2a2.6 2.6 0 0 1 5 1c0 1.6-2.5 2-2.5 3.5" />
      <rect x="11.2" y="16.5" width="1.6" height="1.6" fill="currentColor" stroke="none" />
    </Icon>
  );
}

export function Users(props) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19.5v-1.5a4.5 4.5 0 0 1 4.5-4.5h3a4.5 4.5 0 0 1 4.5 4.5v1.5" />
      <circle cx="16.5" cy="8.5" r="2.5" />
      <path d="M16.5 13.5a4 4 0 0 1 4.5 4v2" />
    </Icon>
  );
}

export function Monitor(props) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="12" />
      <line x1="8" y1="20" x2="16" y2="20" />
      <line x1="12" y1="16" x2="12" y2="20" />
    </Icon>
  );
}

export function Clock(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </Icon>
  );
}

export function Lightbulb(props) {
  return (
    <Icon {...props}>
      <path d="M9 17h6M10 20h4" />
      <path d="M8.5 14.5C7 13 6 11.2 6 9a6 6 0 1 1 12 0c0 2.2-1 4-2.5 5.5l-.5 2.5H9l-.5-2.5Z" />
    </Icon>
  );
}

export function Shuffle(props) {
  return (
    <Icon {...props}>
      <polyline points="16 4 20 4 20 8" />
      <polyline points="16 20 20 20 20 16" />
      <line x1="4" y1="18" x2="20" y2="4" />
      <line x1="4" y1="6" x2="9.5" y2="11" />
      <line x1="14.5" y1="15" x2="20" y2="20" />
    </Icon>
  );
}

export function Sliders(props) {
  return (
    <Icon {...props}>
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <rect x="7" y="4" width="3" height="4" fill="currentColor" />
      <rect x="14" y="10" width="3" height="4" fill="currentColor" />
      <rect x="9" y="16" width="3" height="4" fill="currentColor" />
    </Icon>
  );
}

export function EyeOff(props) {
  return (
    <Icon {...props}>
      <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" />
      <circle cx="12" cy="12" r="2.5" />
      <line x1="4" y1="4" x2="20" y2="20" />
    </Icon>
  );
}

export function Crosshair(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="7" />
      <line x1="12" y1="2.5" x2="12" y2="7" />
      <line x1="12" y1="17" x2="12" y2="21.5" />
      <line x1="2.5" y1="12" x2="7" y2="12" />
      <line x1="17" y1="12" x2="21.5" y2="12" />
    </Icon>
  );
}

export function Shield(props) {
  return (
    <Icon {...props}>
      <polygon points="12 3 20 6 20 12.5 12 21 4 12.5 4 6 12 3" />
    </Icon>
  );
}

export function Bookmark(props) {
  return (
    <Icon {...props}>
      <polygon points="6 4 18 4 18 20 12 16 6 20 6 4" />
    </Icon>
  );
}

export function Keyboard(props) {
  return (
    <Icon {...props}>
      <rect x="2.5" y="5.5" width="19" height="13" />
      <line x1="6" y1="9.5" x2="8" y2="9.5" />
      <line x1="11" y1="9.5" x2="13" y2="9.5" />
      <line x1="16" y1="9.5" x2="18" y2="9.5" />
      <line x1="7.5" y1="14.5" x2="16.5" y2="14.5" />
    </Icon>
  );
}

export function Plus(props) {
  return (
    <Icon {...props}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </Icon>
  );
}

export function Trophy(props) {
  return (
    <Icon {...props}>
      <path d="M7 4h10v6a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v3a3 3 0 0 0 3 3" />
      <path d="M17 6h3v3a3 3 0 0 1-3 3" />
      <line x1="12" y1="15" x2="12" y2="20" />
      <line x1="8" y1="20" x2="16" y2="20" />
    </Icon>
  );
}

export function Compass(props) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.5 8.5 13.2 13.2 8.5 15.5 10.8 10.8 15.5 8.5" />
    </Icon>
  );
}

export function PenTool(props) {
  return (
    <Icon {...props}>
      <polygon points="12 3 19 10 15.5 17 8.5 17 5 10 12 3" />
      <line x1="12" y1="3" x2="12" y2="11" />
      <rect x="7" y="17" width="10" height="3.5" />
    </Icon>
  );
}

export function Calendar(props) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" />
      <line x1="3.5" y1="10" x2="20.5" y2="10" />
      <line x1="8" y1="3" x2="8" y2="6.5" />
      <line x1="16" y1="3" x2="16" y2="6.5" />
    </Icon>
  );
}

export function TrendingUp(props) {
  return (
    <Icon {...props}>
      <polyline points="3 16 9 10 13.5 14.5 21 7" />
      <polyline points="16 7 21 7 21 12" />
    </Icon>
  );
}

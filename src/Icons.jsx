import React from 'react';

function SolidIcon({ children, className = 'w-4 h-4', size, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      {...(size ? { width: size, height: size } : {})}
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

function StrokeIcon({ children, className = 'w-4 h-4', size, strokeWidth = 2.2, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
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
    <SolidIcon {...props}>
      <path d="M6 3.5L20.5 12L6 20.5V3.5Z" />
    </SolidIcon>
  );
}

export function Pause(props) {
  return (
    <SolidIcon {...props}>
      <rect x="5" y="4" width="5" height="16" />
      <rect x="14" y="4" width="5" height="16" />
    </SolidIcon>
  );
}

export function RotateCcw(props) {
  return (
    <StrokeIcon {...props}>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" />
      <polygon points="3.5 3.5 3.5 9.5 9.5 9.5" fill="currentColor" stroke="none" />
    </StrokeIcon>
  );
}

export function FlipVertical2(props) {
  return (
    <SolidIcon {...props}>
      <rect x="3" y="11" width="18" height="2" />
      <polygon points="12,3 7,8.5 10.5,8.5 10.5,10 13.5,10 13.5,8.5 17,8.5" />
      <polygon points="12,21 7,15.5 10.5,15.5 10.5,14 13.5,14 13.5,15.5 17,15.5" />
    </SolidIcon>
  );
}

export function Volume2(props) {
  return (
    <SolidIcon {...props}>
      <path d="M3 9H7.5L13 4V20L7.5 15H3V9Z" />
      <path d="M16 8.2C17.2 9.2 18 10.5 18 12C18 13.5 17.2 14.8 16 15.8L14.6 14.3C15.4 13.7 15.9 12.9 15.9 12C15.9 11.1 15.4 10.3 14.6 9.7L16 8.2Z" />
      <path d="M18.6 5.6C20.7 7.3 22 9.5 22 12C22 14.5 20.7 16.7 18.6 18.4L17.2 16.9C18.9 15.6 19.9 13.9 19.9 12C19.9 10.1 18.9 8.4 17.2 7.1L18.6 5.6Z" />
    </SolidIcon>
  );
}

export function VolumeX(props) {
  return (
    <SolidIcon {...props}>
      <path d="M3 9H7.5L13 4V20L7.5 15H3V9Z" />
      <polygon points="16.5,8.5 18,7 22,11 20.5,12.5" />
      <polygon points="20.5,7 22,8.5 18,12.5 16.5,11" />
      <polygon points="16.5,11.5 18,10 22,14 20.5,15.5" />
      <polygon points="20.5,10 22,11.5 18,15.5 16.5,14" />
    </SolidIcon>
  );
}

export function Settings(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.2 2H13.8L14.5 4.7C15.1 4.9 15.7 5.2 16.2 5.6L18.8 4.4L20.9 6.5L19.4 9C19.7 9.6 19.9 10.2 20 10.8L22.5 11.5V14.5L20 15.2C19.8 15.8 19.5 16.4 19.2 16.9L20.5 19.4L18.4 21.5L15.9 20.1C15.3 20.4 14.7 20.6 14.1 20.8L13.4 23H10.6L9.9 20.8C9.3 20.6 8.7 20.4 8.1 20.1L5.6 21.5L3.5 19.4L4.8 16.9C4.5 16.4 4.2 15.8 4 15.2L1.5 14.5V11.5L4 10.8C4.1 10.2 4.3 9.6 4.6 9L3.1 6.5L5.2 4.4L7.8 5.6C8.3 5.2 8.9 4.9 9.5 4.7L10.2 2ZM12 9C10.3 9 9 10.3 9 12C9 13.7 10.3 15 12 15C13.7 15 15 13.7 15 12C15 10.3 13.7 9 12 9Z"
      />
    </SolidIcon>
  );
}

export function X(props) {
  return (
    <StrokeIcon strokeWidth={2.4} {...props}>
      <line x1="5" y1="5" x2="19" y2="19" />
      <line x1="19" y1="5" x2="5" y2="19" />
    </StrokeIcon>
  );
}

export function ChevronLeft(props) {
  return (
    <StrokeIcon strokeWidth={2.4} {...props}>
      <polyline points="15 5 8 12 15 19" />
    </StrokeIcon>
  );
}

export function ChevronRight(props) {
  return (
    <StrokeIcon strokeWidth={2.4} {...props}>
      <polyline points="9 5 16 12 9 19" />
    </StrokeIcon>
  );
}

export function ChevronsLeft(props) {
  return (
    <StrokeIcon strokeWidth={2.3} {...props}>
      <polyline points="11.5 5 4.5 12 11.5 19" />
      <polyline points="18.5 5 11.5 12 18.5 19" />
    </StrokeIcon>
  );
}

export function ChevronsRight(props) {
  return (
    <StrokeIcon strokeWidth={2.3} {...props}>
      <polyline points="5.5 5 12.5 12 5.5 19" />
      <polyline points="12.5 5 19.5 12 12.5 19" />
    </StrokeIcon>
  );
}

export function ChevronDown(props) {
  return (
    <StrokeIcon strokeWidth={2.4} {...props}>
      <polyline points="5 9 12 16 19 9" />
    </StrokeIcon>
  );
}

export function Flag(props) {
  return (
    <SolidIcon {...props}>
      <rect x="4" y="3" width="2.5" height="18" />
      <polygon points="7.5,3.5 20,3.5 17,8.5 20,13.5 7.5,13.5" />
    </SolidIcon>
  );
}

export function Handshake(props) {
  return (
    <SolidIcon {...props}>
      <path d="M2 9.5L7.5 4L12 7.5L16.5 4L22 9.5L17 16.5L12 20L7 16.5L2 9.5Z" />
      <rect x="8.5" y="11" width="7" height="2" fillOpacity="0.35" />
    </SolidIcon>
  );
}

export function Undo2(props) {
  return (
    <StrokeIcon strokeWidth={2.3} {...props}>
      <polygon points="3.5 10 9.5 5 9.5 15" fill="currentColor" stroke="none" />
      <path d="M9 10h6.5a5 5 0 0 1 0 10H12" />
    </StrokeIcon>
  );
}

export function Share2(props) {
  return (
    <SolidIcon {...props}>
      <rect x="15" y="2.5" width="5.5" height="5.5" />
      <rect x="3.5" y="9.2" width="5.5" height="5.5" />
      <rect x="15" y="16" width="5.5" height="5.5" />
      <polygon points="8.5,10.5 15.5,5.5 16.5,7 9.5,12" />
      <polygon points="9.5,12 16.5,17 15.5,18.5 8.5,13.5" />
    </SolidIcon>
  );
}

export function Download(props) {
  return (
    <SolidIcon {...props}>
      <rect x="10.5" y="3" width="3" height="10" />
      <polygon points="12,16.5 6.5,10.5 17.5,10.5" />
      <polygon points="3.5,15.5 6,15.5 6,18.5 18,18.5 18,15.5 20.5,15.5 20.5,21 3.5,21" />
    </SolidIcon>
  );
}

export function Copy(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3 3H15V7H19V21H7V17H3V3ZM5 5V15H7V7H13V5H5ZM9 9V19H17V9H9Z"
      />
    </SolidIcon>
  );
}

export function Check(props) {
  return (
    <StrokeIcon strokeWidth={2.6} {...props}>
      <polyline points="4.5 12.5 9.5 17.5 19.5 6.5" />
    </StrokeIcon>
  );
}

export function Maximize2(props) {
  return (
    <StrokeIcon strokeWidth={2.3} {...props}>
      <polyline points="14 4 20 4 20 10" />
      <polyline points="10 20 4 20 4 14" />
      <line x1="20" y1="4" x2="13.5" y2="10.5" />
      <line x1="4" y1="20" x2="10.5" y2="13.5" />
    </StrokeIcon>
  );
}

export function Minimize2(props) {
  return (
    <StrokeIcon strokeWidth={2.3} {...props}>
      <polyline points="4 14 10 14 10 20" />
      <polyline points="20 10 14 10 14 4" />
      <line x1="14" y1="10" x2="20" y2="4" />
      <line x1="4" y1="20" x2="10" y2="14" />
    </StrokeIcon>
  );
}

export function Search(props) {
  return (
    <StrokeIcon strokeWidth={2.3} {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <line x1="15.5" y1="15.5" x2="20.5" y2="20.5" />
    </StrokeIcon>
  );
}

export function Target(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.5C6.8 2.5 2.5 6.8 2.5 12C2.5 17.2 6.8 21.5 12 21.5C17.2 21.5 21.5 17.2 21.5 12C21.5 6.8 17.2 2.5 12 2.5ZM12 5.5C8.4 5.5 5.5 8.4 5.5 12C5.5 15.6 8.4 18.5 12 18.5C15.6 18.5 18.5 15.6 18.5 12C18.5 8.4 15.6 5.5 12 5.5ZM12 8.8C10.2 8.8 8.8 10.2 8.8 12C8.8 13.8 10.2 15.2 12 15.2C13.8 15.2 15.2 13.8 15.2 12C15.2 10.2 13.8 8.8 12 8.8Z"
      />
    </SolidIcon>
  );
}

export function Flame(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.5 2C12.5 2 18.5 7 18.5 13.5C18.5 17.6 15.6 21 12 21C8.4 21 5.5 17.6 5.5 13.5C5.5 10.2 7.5 7.4 9 5.8C9 7.8 10.2 9 11.2 9C11.2 6 12.5 2 12.5 2ZM12 12.2C10.6 13.4 9.8 14.8 9.8 16.2C9.8 17.5 10.8 18.5 12 18.5C13.2 18.5 14.2 17.5 14.2 16.2C14.2 14.8 13.4 13.4 12 12.2Z"
      />
    </SolidIcon>
  );
}

export function BookOpen(props) {
  return (
    <SolidIcon {...props}>
      <path d="M2.5 4.5H9.5C10.9 4.5 11.5 5.4 11.5 6.8V20C10.5 19.1 9.2 18.5 7.5 18.5H2.5V4.5Z" />
      <path d="M21.5 4.5H14.5C13.1 4.5 12.5 5.4 12.5 6.8V20C13.5 19.1 14.8 18.5 16.5 18.5H21.5V4.5Z" />
    </SolidIcon>
  );
}

export function Edit3(props) {
  return (
    <SolidIcon {...props}>
      <polygon points="15.5,3.5 20.5,8.5 8.5,20.5 3.5,20.5 3.5,15.5" />
    </SolidIcon>
  );
}

export function Trash2(props) {
  return (
    <SolidIcon {...props}>
      <rect x="8.5" y="2.5" width="7" height="2" />
      <rect x="4" y="5" width="16" height="2.2" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M5.5 8.2H18.5L17.3 21H6.7L5.5 8.2ZM9.2 11V18H10.8V11H9.2ZM13.2 11V18H14.8V11H13.2Z"
      />
    </SolidIcon>
  );
}

export function History(props) {
  return (
    <StrokeIcon strokeWidth={2.2} {...props}>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" />
      <polygon points="3.5 3.5 3.5 9.5 9.5 9.5" fill="currentColor" stroke="none" />
      <polyline points="12 8 12 12.5 15 14" />
    </StrokeIcon>
  );
}

export function Award(props) {
  return (
    <SolidIcon {...props}>
      <circle cx="12" cy="8.5" r="5.5" />
      <polygon points="8,13.5 6.5,21.5 12,18.8 17.5,21.5 16,13.5" />
    </SolidIcon>
  );
}

export function HelpCircle(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.5C6.8 2.5 2.5 6.8 2.5 12C2.5 17.2 6.8 21.5 12 21.5C17.2 21.5 21.5 17.2 21.5 12C21.5 6.8 17.2 2.5 12 2.5ZM11 16H13V18H11V16ZM13 14H11C11 12 13.5 11.6 13.5 9.8C13.5 8.9 12.8 8.2 12 8.2C11.1 8.2 10.5 8.9 10.5 9.8H8.5C8.5 7.8 10.1 6.2 12 6.2C14 6.2 15.5 7.8 15.5 9.8C15.5 12.3 13 12.8 13 14Z"
      />
    </SolidIcon>
  );
}

export function Users(props) {
  return (
    <SolidIcon {...props}>
      <circle cx="9" cy="7.5" r="3.5" />
      <path d="M2.5 20V17.5C2.5 14.5 5 12.5 9 12.5C13 12.5 15.5 14.5 15.5 17.5V20H2.5Z" />
      <circle cx="17" cy="8.5" r="2.6" />
      <path d="M16.8 13C19.6 13.3 21.5 15 21.5 17.6V20H17V17.5C17 15.8 16.5 14.3 15.6 13.1C16 13 16.4 13 16.8 13Z" />
    </SolidIcon>
  );
}

export function Monitor(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M2.5 4H21.5V16.5H2.5V4ZM4.8 6.3V14.2H19.2V6.3H4.8Z"
      />
      <rect x="10.5" y="16.5" width="3" height="2.5" />
      <rect x="7" y="19" width="10" height="2" />
    </SolidIcon>
  );
}

export function Clock(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.5C6.8 2.5 2.5 6.8 2.5 12C2.5 17.2 6.8 21.5 12 21.5C17.2 21.5 21.5 17.2 21.5 12C21.5 6.8 17.2 2.5 12 2.5ZM11 6.5H13V11.6L16.4 13.6L15.4 15.3L11 12.7V6.5Z"
      />
    </SolidIcon>
  );
}

export function Lightbulb(props) {
  return (
    <SolidIcon {...props}>
      <path d="M12 2.5C8.4 2.5 5.5 5.4 5.5 9C5.5 11.4 6.8 13.5 8.5 14.6V17H15.5V14.6C17.2 13.5 18.5 11.4 18.5 9C18.5 5.4 15.6 2.5 12 2.5Z" />
      <rect x="9" y="18.2" width="6" height="1.6" />
      <rect x="10" y="20.5" width="4" height="1.5" />
    </SolidIcon>
  );
}

export function Shuffle(props) {
  return (
    <StrokeIcon strokeWidth={2.2} {...props}>
      <polyline points="16 4 20 4 20 8" />
      <polyline points="16 20 20 20 20 16" />
      <line x1="4" y1="18" x2="20" y2="4" />
      <line x1="4" y1="6" x2="9.5" y2="11" />
      <line x1="14.5" y1="15" x2="20" y2="20" />
    </StrokeIcon>
  );
}

export function Sliders(props) {
  return (
    <SolidIcon {...props}>
      <rect x="3" y="5" width="18" height="2" />
      <rect x="6" y="3.5" width="3.5" height="5" />
      <rect x="3" y="11" width="18" height="2" />
      <rect x="14.5" y="9.5" width="3.5" height="5" />
      <rect x="3" y="17" width="18" height="2" />
      <rect x="9" y="15.5" width="3.5" height="5" />
    </SolidIcon>
  );
}

export function EyeOff(props) {
  return (
    <StrokeIcon strokeWidth={2.2} {...props}>
      <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
      <line x1="4" y1="4" x2="20" y2="20" />
    </StrokeIcon>
  );
}

export function Crosshair(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11 2H13V4.6C16.4 5 19 7.6 19.4 11H22V13H19.4C19 16.4 16.4 19 13 19.4V22H11V19.4C7.6 19 5 16.4 4.6 13H2V11H4.6C5 7.6 7.6 5 11 4.6V2ZM12 6.8C9.1 6.8 6.8 9.1 6.8 12C6.8 14.9 9.1 17.2 12 17.2C14.9 17.2 17.2 14.9 17.2 12C17.2 9.1 14.9 6.8 12 6.8Z"
      />
      <rect x="10.8" y="10.8" width="2.4" height="2.4" />
    </SolidIcon>
  );
}

export function Shield(props) {
  return (
    <SolidIcon {...props}>
      <polygon points="12,2.5 20,5.5 20,12.5 12,21.5 4,12.5 4,5.5" />
    </SolidIcon>
  );
}

export function Bookmark(props) {
  return (
    <SolidIcon {...props}>
      <polygon points="5.5,3.5 18.5,3.5 18.5,21 12,16.5 5.5,21" />
    </SolidIcon>
  );
}

export function Keyboard(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M2.5 5H21.5V19H2.5V5ZM5.5 8.5V10.5H8V8.5H5.5ZM10.8 8.5V10.5H13.2V8.5H10.8ZM16 8.5V10.5H18.5V8.5H16ZM7.5 13.5V15.5H16.5V13.5H7.5Z"
      />
    </SolidIcon>
  );
}

export function Plus(props) {
  return (
    <StrokeIcon strokeWidth={2.5} {...props}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </StrokeIcon>
  );
}

export function Trophy(props) {
  return (
    <SolidIcon {...props}>
      <path d="M6.5 3.5H17.5V9.5C17.5 12.5 15 15 12 15C9 15 6.5 12.5 6.5 9.5V3.5Z" />
      <path d="M3 5H6.5V11C4.5 11 3 9.5 3 7.5V5Z" />
      <path d="M17.5 5H21V7.5C21 9.5 19.5 11 17.5 11V5Z" />
      <rect x="10.5" y="14.5" width="3" height="4" />
      <rect x="7" y="18.5" width="10" height="2.5" />
    </SolidIcon>
  );
}

export function Compass(props) {
  return (
    <SolidIcon {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.5C6.8 2.5 2.5 6.8 2.5 12C2.5 17.2 6.8 21.5 12 21.5C17.2 21.5 21.5 17.2 21.5 12C21.5 6.8 17.2 2.5 12 2.5ZM16.2 7.8L13.6 13.6L7.8 16.2L10.4 10.4L16.2 7.8Z"
      />
    </SolidIcon>
  );
}

export function PenTool(props) {
  return (
    <SolidIcon {...props}>
      <polygon points="12,2.5 19.5,10 15.8,17 8.2,17 4.5,10" />
      <rect x="7" y="18" width="10" height="3" />
    </SolidIcon>
  );
}

export function Calendar(props) {
  return (
    <SolidIcon {...props}>
      <rect x="7" y="2.5" width="2.2" height="3" />
      <rect x="14.8" y="2.5" width="2.2" height="3" />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3.5 5H20.5V20.5H3.5V5ZM5.8 10V18.2H18.2V10H5.8Z"
      />
    </SolidIcon>
  );
}

export function TrendingUp(props) {
  return (
    <StrokeIcon strokeWidth={2.4} {...props}>
      <polyline points="3 16 9 10 13.5 14.5 20.5 7.5" />
      <polyline points="15.5 7.5 20.5 7.5 20.5 12.5" />
    </StrokeIcon>
  );
}

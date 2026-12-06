"use client";
/**
 * Hugeicons, exposed under the names the app already uses so every screen draws from one set.
 * Size comes from className (size-4, size-5…); stroke defaults to 1.6 for the Hugeicons line weight.
 */
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Activity01Icon, Add01Icon, AlarmClockIcon, Archive01Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowUp01Icon,
  BodyPartMuscleIcon, BubbleChatIcon, Calendar03Icon, Cancel01Icon, CheckListIcon, Clock01Icon, ComputerIcon, Delete02Icon,
  File01Icon, FileDownloadIcon, Fire02Icon, ImageAdd01Icon, Loading03Icon, Maximize01Icon, Mic01Icon, Moon02Icon,
  Notification01Icon, Notification03Icon, NotificationOff01Icon, PrinterIcon, Pulse01Icon, Search01Icon,
  SquareIcon, SquareLock02Icon, Target02Icon, ArrowDown01Icon, Book02Icon, PencilEdit02Icon, Stethoscope02Icon, Sun03Icon, SunriseIcon, Tick02Icon, Undo02Icon,
} from "@hugeicons/core-free-icons";

export interface IconProps { className?: string; strokeWidth?: number; size?: number | string; style?: React.CSSProperties; "aria-hidden"?: boolean; "aria-label"?: string }
export type Icon = (p: IconProps) => React.ReactElement;

function make(svg: IconSvgElement): Icon {
  const C = ({ className, strokeWidth = 1.6, size = 24, ...rest }: IconProps) => (
    <HugeiconsIcon icon={svg} size={size} strokeWidth={strokeWidth} className={className} aria-hidden {...rest} />
  );
  return C;
}

export const Activity = make(Activity01Icon);
export const AlarmClock = make(AlarmClockIcon);
export const Archive = make(Archive01Icon);
export const ArrowLeft = make(ArrowLeft01Icon);
export const ArrowUp = make(ArrowUp01Icon);
export const Bell = make(Notification01Icon);
export const BellOff = make(NotificationOff01Icon);
export const BellRing = make(Notification03Icon);
export const CalendarClock = make(Calendar03Icon);
export const Check = make(Tick02Icon);
export const ChevronLeft = make(ArrowLeft01Icon);
export const ChevronRight = make(ArrowRight01Icon);
export const Clock = make(Clock01Icon);
export const FileDown = make(FileDownloadIcon);
export const FileText = make(File01Icon);
export const Flame = make(Fire02Icon);
export const HeartPulse = make(Pulse01Icon);
export const ImagePlus = make(ImageAdd01Icon);
export const ListTodo = make(CheckListIcon);
export const Loader2 = make(Loading03Icon);
export const Lock = make(SquareLock02Icon);
export const Maximize2 = make(Maximize01Icon);
export const MessageCircle = make(BubbleChatIcon);
export const Mic = make(Mic01Icon);
export const Monitor = make(ComputerIcon);
export const Moon = make(Moon02Icon);
export const Target = make(Target02Icon);
export const BookOpen = make(Book02Icon);
export const ChevronDown = make(ArrowDown01Icon);
export const Pencil = make(PencilEdit02Icon);
export const PersonStanding = make(BodyPartMuscleIcon);
export const Plus = make(Add01Icon);
export const Printer = make(PrinterIcon);
export const RotateCcw = make(Undo02Icon);
export const Search = make(Search01Icon);
export const Square = make(SquareIcon);
export const Stethoscope = make(Stethoscope02Icon);
export const Sun = make(Sun03Icon);
export const Sunrise = make(SunriseIcon);
export const Trash2 = make(Delete02Icon);
export const X = make(Cancel01Icon);

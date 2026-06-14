import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 18, children, ...props }: IconProps & { children: React.ReactNode }) {
  return <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 24 24" width={size} {...props}>{children}</svg>;
}

const stroke = { stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeWidth: 1.8 };

export function GridIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /></Icon>; }
export function FolderIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M3.5 7.5h6l2-2h9v14h-17z" /></Icon>; }
export function SparkIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5zM19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z" /></Icon>; }
export function DocumentIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 12h6M9 16h6" /></Icon>; }
export function NoteIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" /></Icon>; }
export function TaskIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="m4 7 2 2 3-4M11 7h9M4 14l2 2 3-4M11 14h9" /></Icon>; }
export function MilestoneIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M5 21V4m0 1h12l-2 4 2 4H5" /></Icon>; }
export function TimelineIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M4 6h4v4H4zM10 7h10M4 14h4v4H4zM10 15h10" /></Icon>; }
export function ChatIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M4 5h16v12H9l-5 4z" /></Icon>; }
export function ArrowIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M5 12h14m-5-5 5 5-5 5" /></Icon>; }
export function BackIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M19 12H5m5-5-5 5 5 5" /></Icon>; }
export function PlusIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M12 5v14M5 12h14" /></Icon>; }
export function TrashIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M5 7h14M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v5M14 11v5" /></Icon>; }
export function CheckIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="m5 12 4 4L19 6" /></Icon>; }
export function ClockIcon(props: IconProps) { return <Icon {...props}><circle {...stroke} cx="12" cy="12" r="8.5" /><path {...stroke} d="M12 7v5l3 2" /></Icon>; }
export function SettingsIcon(props: IconProps) { return <Icon {...props}><circle {...stroke} cx="12" cy="12" r="3" /><path {...stroke} d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1A8 8 0 0 0 14.8 6L14.5 3h-5L9.2 6a8 8 0 0 0-1.7 1.1l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1A8 8 0 0 0 9.2 18l.3 3h5l.3-3a8 8 0 0 0 1.7-1.1l2.4 1 2-3.4-2-1.5a7 7 0 0 0 .1-1Z" /></Icon>; }
export function LayersIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5" /></Icon>; }
export function AlertIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M12 4 3.5 19h17zM12 9v4M12 16h.01" /></Icon>; }
export function EditIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="m4 20 4.2-1 10.6-10.6a2.1 2.1 0 0 0-3-3L5.2 16zM14.8 6.4l3 3" /></Icon>; }
export function CloseIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="m6 6 12 12M18 6 6 18" /></Icon>; }
export function RefreshIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M20 7v5h-5M4 17v-5h5M18.5 11a7 7 0 0 0-12-3L4 12m16 0-2.5 4a7 7 0 0 1-12 0" /></Icon>; }
export function EyeIcon(props: IconProps) { return <Icon {...props}><path {...stroke} d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle {...stroke} cx="12" cy="12" r="2.5" /></Icon>; }

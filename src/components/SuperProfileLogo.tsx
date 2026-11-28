import Image from "next/image";

type SuperProfileLogoProps = {
  size?: number;
  className?: string;
  wordmarkClassName?: string;
};

export default function SuperProfileLogo({
  size = 40,
  className = "",
  wordmarkClassName = "text-base text-slate-950",
}: SuperProfileLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Image
        src="/superprofile-mark.png"
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        className="shrink-0 object-contain"
      />
      <span className={`whitespace-nowrap tracking-tight ${wordmarkClassName}`}>
        <span className="font-bold">Super</span>
        <span className="font-normal">Profile</span>
      </span>
    </span>
  );
}

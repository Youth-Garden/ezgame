import type { SVGProps } from "react";

export type GrassTuftVariant = 0 | 1 | 2;

export interface GrassTuftIconProps extends SVGProps<SVGSVGElement> {
  variant?: GrassTuftVariant;
  size?: number | string;
}

/**
 * Hand-drawn aesthetic micro-grass tufts for board cells in Animal Chess.
 * Organic blades with soft green tones mirroring the banner illustration.
 */
export function AnimalChessGrassTuftIcon({
  variant = 0,
  size = 18,
  className = "",
  ...props
}: GrassTuftIconProps) {
  if (variant === 1) {
    // 3-blade lush tuft
    return (
      <svg
        viewBox="0 0 24 20"
        width={size}
        height={typeof size === "number" ? Math.round((size * 20) / 24) : size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        {...props}
      >
        {/* Left blade */}
        <path
          d="M12 18C10 13 6 8 3 7C5 11 9 16 12 18Z"
          fill="#3B6E1E"
          opacity="0.55"
        />
        {/* Right blade */}
        <path
          d="M12 18C14 13 18 9 21 8C19 12 15 16 12 18Z"
          fill="#4D8628"
          opacity="0.6"
        />
        {/* Center blade (tallest) */}
        <path
          d="M11 19C11.5 12 11 5 12.5 2C13.5 5 13.5 12 13 19Z"
          fill="#6BA636"
          opacity="0.75"
        />
        {/* Small ground shadow */}
        <ellipse
          cx="12"
          cy="18.5"
          rx="5"
          ry="1"
          fill="#204010"
          opacity="0.25"
        />
      </svg>
    );
  }

  if (variant === 2) {
    // 2-blade gentle slant tuft
    return (
      <svg
        viewBox="0 0 20 16"
        width={size}
        height={typeof size === "number" ? Math.round((size * 16) / 20) : size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        {...props}
      >
        {/* Left tall curved blade */}
        <path
          d="M10 15C8 10 5 6 2 5C4 8 8 13 10 15Z"
          fill="#447C22"
          opacity="0.6"
        />
        {/* Right blade */}
        <path
          d="M10 15C12 11 15 7 18 7C16 10 13 13 10 15Z"
          fill="#6BA636"
          opacity="0.7"
        />
        <ellipse cx="10" cy="15" rx="4" ry="1" fill="#204010" opacity="0.2" />
      </svg>
    );
  }

  // Variant 0: 4-blade cheerful spread tuft
  return (
    <svg
      viewBox="0 0 24 20"
      width={size}
      height={typeof size === "number" ? Math.round((size * 20) / 24) : size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Outer left */}
      <path
        d="M12 18C9 14 5 10 2 10C4 13 8 16 12 18Z"
        fill="#36661A"
        opacity="0.5"
      />
      {/* Outer right */}
      <path
        d="M12 18C15 14 19 11 22 11C20 14 16 16 12 18Z"
        fill="#407720"
        opacity="0.55"
      />
      {/* Inner left */}
      <path
        d="M12 18C10.5 12 8.5 6 7 4C9 8 11 13 12 18Z"
        fill="#5E982E"
        opacity="0.7"
      />
      {/* Inner right */}
      <path
        d="M12 18C13 11 14.5 5 16 3C15.5 8 13.5 13 12 18Z"
        fill="#72B23B"
        opacity="0.75"
      />
      <ellipse
        cx="12"
        cy="18.5"
        rx="5.5"
        ry="1"
        fill="#204010"
        opacity="0.25"
      />
    </svg>
  );
}

export const AnimalChessGrassTuft0 = (
  props: SVGProps<SVGSVGElement> & { size?: number | string },
) => <AnimalChessGrassTuftIcon variant={0} {...props} />;

export const AnimalChessGrassTuft1 = (
  props: SVGProps<SVGSVGElement> & { size?: number | string },
) => <AnimalChessGrassTuftIcon variant={1} {...props} />;

export const AnimalChessGrassTuft2 = (
  props: SVGProps<SVGSVGElement> & { size?: number | string },
) => <AnimalChessGrassTuftIcon variant={2} {...props} />;

export type PebbleVariant = 0 | 1 | 2;

export interface SteppingPebblesProps extends SVGProps<SVGSVGElement> {
  variant?: PebbleVariant;
  size?: number | string;
}

/**
 * Aesthetic natural stepping pebbles / stones (sỏi nhẹ tự nhiên)
 * Mirrors game illustration aesthetic: smooth earthy river-pebble contours with subtle highlight and soft shadow.
 */
export function AnimalChessPebblesIcon({
  variant = 0,
  size = 18,
  className = "",
  ...props
}: SteppingPebblesProps) {
  if (variant === 1) {
    // 2 smooth pebbles: 1 medium, 1 tiny pebble
    return (
      <svg
        viewBox="0 0 24 16"
        width={size}
        height={typeof size === "number" ? Math.round((size * 16) / 24) : size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        {...props}
      >
        <ellipse
          cx="8.5"
          cy="11.5"
          rx="6"
          ry="2.2"
          fill="#1e360f"
          opacity="0.25"
        />
        <ellipse
          cx="17"
          cy="12"
          rx="3.5"
          ry="1.4"
          fill="#1e360f"
          opacity="0.2"
        />

        <path
          d="M3.5 10C2.5 7.5 5 4.5 9 5C13 5.5 14.5 8 13.5 10.5C12.5 12 5 12 3.5 10Z"
          fill="#D6C4A5"
        />
        <path
          d="M5 7.5C5.5 6 7.5 5.5 9.5 5.8C10.5 6 11 7 10 7.5C8 8 6 8.5 5 7.5Z"
          fill="#FFF9EE"
          opacity="0.65"
        />

        <path
          d="M14.5 11C14 9.5 15.5 8 17.5 8.2C19.5 8.5 20 10 19.5 11.2C19 12 15 12 14.5 11Z"
          fill="#C4B190"
        />
        <ellipse
          cx="17"
          cy="9.2"
          rx="1.2"
          ry="0.6"
          fill="#FFFDF8"
          opacity="0.5"
        />
      </svg>
    );
  }

  if (variant === 2) {
    // 3 micro-pebbles cluster (rải sỏi nhẹ tự nhiên góc ô)
    return (
      <svg
        viewBox="0 0 20 14"
        width={size}
        height={typeof size === "number" ? Math.round((size * 14) / 20) : size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        {...props}
      >
        <ellipse cx="6" cy="10" rx="4" ry="1.6" fill="#1e360f" opacity="0.22" />
        <ellipse
          cx="14"
          cy="9.5"
          rx="3.5"
          ry="1.4"
          fill="#1e360f"
          opacity="0.18"
        />

        <path
          d="M2.5 9C2 7 3.8 5.2 6.5 5.5C9.2 5.8 9.8 7.6 9 9.2C8 10.2 3.5 10.2 2.5 9Z"
          fill="#CEBD9C"
        />
        <path
          d="M3.8 7.2C4.2 6 5.6 5.8 7 6C7.5 6.2 7.2 7 6.2 7.2C5 7.4 4 7.8 3.8 7.2Z"
          fill="#FFFBF2"
          opacity="0.6"
        />

        <path
          d="M11.5 8.5C11 7.2 12.2 6 14 6.2C15.8 6.5 16.5 7.8 16 8.8C15.2 9.6 12 9.6 11.5 8.5Z"
          fill="#BFA985"
        />

        <circle cx="10" cy="11.5" r="1.1" fill="#D8C8AC" />
      </svg>
    );
  }

  // Variant 0: Single organic rounded stepping stone (viên sỏi tròn dẹt nhẵn)
  return (
    <svg
      viewBox="0 0 22 16"
      width={size}
      height={typeof size === "number" ? Math.round((size * 16) / 22) : size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <ellipse
        cx="11"
        cy="11.5"
        rx="7.5"
        ry="2.6"
        fill="#1e360f"
        opacity="0.26"
      />

      <path
        d="M4 10C2.8 7 5.5 4 11 4.2C16.5 4.5 18.5 7.2 17.5 10.2C16.5 12.2 6 12.2 4 10Z"
        fill="#DDD0B8"
      />
      <path
        d="M5 10.5C6.5 11.8 14.5 11.8 16.5 10.2C15.5 11.4 7 11.8 5 10.5Z"
        fill="#B8A381"
        opacity="0.8"
      />
      <path
        d="M6 7C7 5 10 4.5 13 4.8C15 5 15.5 6.2 14 6.8C11.5 7.6 8 8 6 7Z"
        fill="#FFFFFF"
        opacity="0.65"
      />
    </svg>
  );
}

export const AnimalChessPebbles0 = (
  props: SVGProps<SVGSVGElement> & { size?: number | string },
) => <AnimalChessPebblesIcon variant={0} {...props} />;

export const AnimalChessPebbles1 = (
  props: SVGProps<SVGSVGElement> & { size?: number | string },
) => <AnimalChessPebblesIcon variant={1} {...props} />;

export const AnimalChessPebbles2 = (
  props: SVGProps<SVGSVGElement> & { size?: number | string },
) => <AnimalChessPebblesIcon variant={2} {...props} />;

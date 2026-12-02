import { useState } from 'react';
import { Camera } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  eager = false,
  fallbackLabel,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center bg-[#181818] px-6 text-center text-[#F5F1E8]/80"
        role="img"
        aria-label={alt}
      >
        <Camera className="mb-3 h-7 w-7 text-[#C6A66B]" aria-hidden="true" />
        <p className="font-serif text-lg tracking-wide text-[#F5F1E8]">{fallbackLabel || alt}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function ServiceEditorialPlate({ variant }: { variant: 'social' | 'branding' }) {
  if (variant === 'social') {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#151515] p-6">
        <svg
          viewBox="0 0 360 270"
          className="h-full w-full"
          role="img"
          aria-label="Social Media Creative Design grid artwork"
        >
          <rect x="0" y="0" width="360" height="270" fill="#151515" />
          <rect x="28" y="28" width="94" height="122" rx="4" fill="#1D1D1D" stroke="#C6A66B" strokeOpacity="0.45" />
          <rect x="133" y="28" width="94" height="122" rx="4" fill="#23201B" stroke="#C6A66B" strokeOpacity="0.85" />
          <rect x="238" y="28" width="94" height="122" rx="4" fill="#1D1D1D" stroke="#484848" />
          <circle cx="180" cy="76" r="24" fill="none" stroke="#C6A66B" strokeWidth="1.5" />
          <path d="M168 92 L180 62 L192 92 Z" fill="#C6A66B" fillOpacity="0.8" />
          <line x1="44" y1="68" x2="106" y2="68" stroke="#F5F1E8" strokeOpacity="0.5" strokeWidth="1.5" />
          <line x1="44" y1="84" x2="92" y2="84" stroke="#C6A66B" strokeOpacity="0.65" strokeWidth="1.5" />
          <line x1="254" y1="74" x2="316" y2="74" stroke="#F5F1E8" strokeOpacity="0.4" strokeWidth="1.5" />
          <rect x="28" y="166" width="304" height="76" rx="4" fill="#181818" stroke="#484848" strokeOpacity="0.7" />
          <text
            x="48"
            y="198"
            fill="#F5F1E8"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontSize="20"
            letterSpacing="2"
          >
            CURATED FEED ARCHITECTURE
          </text>
          <text
            x="48"
            y="222"
            fill="#C6A66B"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontSize="11"
            letterSpacing="1.5"
          >
            CAROUSELS · REEL COVERS · CAMPAIGNS
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#151515] p-6">
      <svg
        viewBox="0 0 360 270"
        className="h-full w-full"
        role="img"
        aria-label="Branding and Print Design monograph artwork"
      >
        <rect x="0" y="0" width="360" height="270" fill="#151515" />
        <rect x="44" y="34" width="176" height="202" fill="#F5F1E8" />
        <rect x="56" y="46" width="152" height="178" fill="none" stroke="#C6A66B" strokeWidth="1" />
        <circle cx="132" cy="112" r="32" fill="none" stroke="#111111" strokeWidth="1.2" />
        <circle cx="132" cy="112" r="24" fill="none" stroke="#C6A66B" strokeWidth="1" />
        <text
          x="132"
          y="119"
          textAnchor="middle"
          fill="#111111"
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontSize="24"
          fontWeight="600"
        >
          SV
        </text>
        <line x1="88" y1="166" x2="176" y2="166" stroke="#111111" strokeOpacity="0.4" strokeWidth="1" />
        <text
          x="132"
          y="188"
          textAnchor="middle"
          fill="#484848"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="9"
          letterSpacing="2"
        >
          PRINT &amp; FOIL SPECIMEN
        </text>
        <rect x="196" y="88" width="124" height="148" fill="#1C1C1C" stroke="#C6A66B" strokeOpacity="0.7" />
        <line x1="216" y1="126" x2="300" y2="126" stroke="#C6A66B" strokeWidth="1.2" />
        <line x1="216" y1="146" x2="288" y2="146" stroke="#F5F1E8" strokeOpacity="0.5" strokeWidth="1" />
        <line x1="216" y1="164" x2="274" y2="164" stroke="#F5F1E8" strokeOpacity="0.35" strokeWidth="1" />
        <text
          x="216"
          y="206"
          fill="#C6A66B"
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontSize="15"
        >
          Press Ready
        </text>
      </svg>
    </div>
  );
}
